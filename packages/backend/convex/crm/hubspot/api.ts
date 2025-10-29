/**
 * HubSpot API wrappers for CRM operations.
 * All functions use HubSpot REST API via fetch().
 */

import { internal } from '../../_generated/api';
import type { ActionCtx } from '../../_generated/server';
import type { LeadPii } from '../../runtime/types';
import type { LeadSyncContext } from '../queries';
import { domainFrom, hasBusinessEmail } from '../utils';
import { ensureFreshHubspotToken } from './utils';

/**
 * Shared HubSpot API response types.
 * Single source of truth to avoid duplication.
 */
type HubSpotSearchResponse = {
  results: Array<{
    id: string;
    properties: Record<string, string>;
  }>;
};

type HubSpotCreateResponse = {
  id: string;
};

/**
 * UTM parameter type shared across all CRM sync functions.
 * Single source of truth to avoid duplication.
 */
type UtmParams = {
  source?: string;
  medium?: string;
  campaign?: string;
  content?: string;
  term?: string;
};

/**
 * Main HubSpot sync orchestrator.
 * Implements the full V1 sync flow per tasks/crm.md.
 */
export const syncLeadToHubspot = async (ctx: ActionCtx, context: LeadSyncContext) => {
  try {
    // 1. Get fresh access token
    const { accessToken } = await ensureFreshHubspotToken(
      ctx,
      context.businessProfileId,
      context.quizOwnerId
    );

    // 2. Get PII (type-safe via LeadSyncContext schema using LeadProcessingOutputSchema.shape.pii)
    const pii = context.lead.pii;

    // 3. Skip if no email (cannot sync without email)
    if (!pii.email) {
      await ctx.runMutation(internal.crm.hubspot.mutations._updateHubspotSyncStatus, {
        leadId: context.lead._id,
        status: {
          status: 'error',
          lastError: 'No email provided - cannot sync to HubSpot',
          lastSyncAt: Date.now(),
        },
      });
      return { success: false, reason: 'no_email' };
    }

    // 4. Decide if we should create a company
    const shouldCreateCompany =
      hasBusinessEmail(pii.email) && !!pii.companyName && pii.companyName.trim().length > 0;

    // 5. Upsert Contact
    const contactId = await upsertContact({
      accessToken,
      pii,
      leadScore: context.lead.leadScore,
      quizTitle: context.quiz.title,
      submissionId: context.submission._id,
      utm: context.sessionMeta?.utm,
    });

    let companyId: string | null = null;

    // 6. If rules pass, upsert Company and associate
    if (shouldCreateCompany) {
      companyId = await upsertCompany({
        accessToken,
        email: pii.email,
        companyName: pii.companyName ?? '', // Note, this field will always be valid given shouldCreateCompany; making typescript happy.
      });

      // Associate Contact to Company
      await associateContactToCompany({
        accessToken,
        contactId,
        companyId,
      });
    }

    // 7. Create Note with context
    await createNote({
      accessToken,
      contactId,
      companyId,
      quizTitle: context.quiz.title,
      leadScore: context.lead.leadScore,
      notes: context.lead.notes ?? null,
      utm: context.sessionMeta?.utm,
      submissionId: context.submission._id,
    });

    // 8. Update sync status
    await ctx.runMutation(internal.crm.hubspot.mutations._updateHubspotSyncStatus, {
      leadId: context.lead._id,
      status: {
        status: 'ok',
        contactId,
        companyId,
        lastSyncAt: Date.now(),
      },
    });

    return { success: true, contactId, companyId };
  } catch (error) {
    // Handle errors and update sync status
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';

    await ctx.runMutation(internal.crm.hubspot.mutations._updateHubspotSyncStatus, {
      leadId: context.lead._id,
      status: {
        status: 'error',
        lastError: errorMessage,
        lastSyncAt: Date.now(),
      },
    });

    throw error;
  }
};

/**
 * Builds custom HubSpot properties from lead data.
 */
function buildCustomProperties(params: {
  leadScore: number | string;
  quizTitle: string;
  submissionId: string;
  utm?: UtmParams;
}): Record<string, string | number | null> {
  const { leadScore, quizTitle, submissionId, utm } = params;

  const customProps: Record<string, string | number | null> = {
    aery_last_quiz_title: quizTitle,
    aery_last_submission_id: submissionId,
  };

  // Handle lead score (mutually exclusive: num OR label)
  if (typeof leadScore === 'number') {
    customProps.aery_lead_score_num = leadScore;
    customProps.aery_lead_score_label = ''; // Clear label
  } else {
    customProps.aery_lead_score_label = leadScore;
    // Clearing numeric property must use null (empty string 400s)
    customProps.aery_lead_score_num = null; // Clear num
  }

  // Add UTM fields if present
  if (utm?.source) customProps.aery_utm_source = utm.source;
  if (utm?.medium) customProps.aery_utm_medium = utm.medium;
  if (utm?.campaign) customProps.aery_utm_campaign = utm.campaign;
  if (utm?.content) customProps.aery_utm_content = utm.content;
  if (utm?.term) customProps.aery_utm_term = utm.term;

  return customProps;
}

/**
 * Searches for existing HubSpot contact by email.
 */
async function searchContactByEmail(
  accessToken: string,
  email: string
): Promise<HubSpotSearchResponse> {
  const response = await fetch('https://api.hubapi.com/crm/v3/objects/contacts/search', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      filterGroups: [
        {
          filters: [
            {
              propertyName: 'email',
              operator: 'EQ',
              value: email,
            },
          ],
        },
      ],
      properties: ['email', 'aery_last_submission_id'],
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`HubSpot contact search failed: ${response.status} - ${errorText}`);
  }

  // Trust boundary: HubSpot API contract guarantees this shape per their API docs
  // https://developers.hubspot.com/docs/api/crm/search
  return response.json() as Promise<HubSpotSearchResponse>;
}

/**
 * Updates an existing HubSpot contact.
 */
async function updateContact(
  accessToken: string,
  contactId: string,
  properties: Record<string, string | number | null>
): Promise<void> {
  const response = await fetch(`https://api.hubapi.com/crm/v3/objects/contacts/${contactId}`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ properties }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`HubSpot contact update failed: ${response.status} - ${errorText}`);
  }
}

/**
 * Creates a new HubSpot contact.
 */
async function createContact(
  accessToken: string,
  pii: LeadPii,
  customProps: Record<string, string | number | null>
): Promise<string> {
  const coreProps: Record<string, string> = {};
  if (pii.email) coreProps.email = pii.email;
  if (pii.firstName) coreProps.firstname = pii.firstName;
  if (pii.lastName) coreProps.lastname = pii.lastName;
  if (pii.phone) coreProps.phone = pii.phone;
  if (pii.address) coreProps.address = pii.address;

  // For creates, omit null-valued properties (clears only apply to updates)
  const filteredCustomProps = Object.fromEntries(
    Object.entries(customProps).filter(([, v]) => v !== null)
  ) as Record<string, string | number>;

  const response = await fetch('https://api.hubapi.com/crm/v3/objects/contacts', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      properties: {
        ...coreProps,
        ...filteredCustomProps,
      },
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`HubSpot contact create failed: ${response.status} - ${errorText}`);
  }

  // Trust boundary: HubSpot API contract guarantees id field in successful create response
  // https://developers.hubspot.com/docs/api/crm/contacts
  const data = (await response.json()) as HubSpotCreateResponse;
  return data.id;
}

/**
 * Upserts a HubSpot Contact by email.
 * Implements idempotency via aery_last_submission_id check.
 * Returns the Contact ID.
 */
export async function upsertContact(params: {
  accessToken: string;
  pii: LeadPii;
  leadScore: number | string;
  quizTitle: string;
  submissionId: string;
  utm?: UtmParams;
}): Promise<string> {
  const { accessToken, pii, leadScore, quizTitle, submissionId, utm } = params;

  if (!pii.email) {
    throw new Error('Email is required for contact upsert');
  }

  // Build custom properties
  const customProps = buildCustomProperties({ leadScore, quizTitle, submissionId, utm });

  // Search for existing contact by email
  const searchData = await searchContactByEmail(accessToken, pii.email);

  // Check idempotency
  if (searchData.results.length > 0) {
    const existingContact = searchData.results[0];
    if (!existingContact) {
      throw new Error('Unexpected: contact search returned empty result');
    }

    const existingSubmissionId = existingContact.properties.aery_last_submission_id;

    if (existingSubmissionId === submissionId) {
      // Idempotency: same submission, no-op
      return existingContact.id;
    }

    // Update existing contact (merge policy: only overwrite aery_* fields)
    await updateContact(accessToken, existingContact.id, customProps);
    return existingContact.id;
  }

  // Create new contact
  return createContact(accessToken, pii, customProps);
}

/**
 * Searches for existing HubSpot company by domain.
 */
async function searchCompanyByDomain(
  accessToken: string,
  domain: string
): Promise<HubSpotSearchResponse> {
  const response = await fetch('https://api.hubapi.com/crm/v3/objects/companies/search', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      filterGroups: [
        {
          filters: [
            {
              propertyName: 'domain',
              operator: 'EQ',
              value: domain,
            },
          ],
        },
      ],
      properties: ['domain', 'name'],
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`HubSpot company search failed: ${response.status} - ${errorText}`);
  }

  // Trust boundary: HubSpot API contract guarantees this shape per their API docs
  // https://developers.hubspot.com/docs/api/crm/search
  return response.json() as Promise<HubSpotSearchResponse>;
}

/**
 * Creates a new HubSpot company.
 */
async function createCompany(
  accessToken: string,
  companyName: string,
  domain: string
): Promise<string> {
  const response = await fetch('https://api.hubapi.com/crm/v3/objects/companies', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      properties: {
        name: companyName,
        domain,
        website: `https://${domain}`,
      },
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`HubSpot company create failed: ${response.status} - ${errorText}`);
  }

  // Trust boundary: HubSpot API contract guarantees id field in successful create response
  // https://developers.hubspot.com/docs/api/crm/companies
  const data = (await response.json()) as HubSpotCreateResponse;
  return data.id;
}

/**
 * Upserts a HubSpot Company by domain.
 * Returns the Company ID.
 */
export async function upsertCompany(params: {
  accessToken: string;
  email: string;
  companyName: string;
}): Promise<string> {
  const { accessToken, email, companyName } = params;

  // Extract domain from email
  const domain = domainFrom(email);
  if (!domain) {
    throw new Error('Cannot extract domain from email');
  }

  // Search for existing company by domain
  const searchData = await searchCompanyByDomain(accessToken, domain);

  // If company exists, return existing ID (no update in V1)
  if (searchData.results.length > 0) {
    const existingCompany = searchData.results[0];
    if (!existingCompany) {
      throw new Error('Unexpected: company search returned empty result');
    }
    return existingCompany.id;
  }

  // Create new company
  return createCompany(accessToken, companyName, domain);
}

/**
 * Builds note body from template.
 */
function buildNoteBody(params: {
  quizTitle: string;
  leadScore: number | string;
  notes: string | null;
  utm?: UtmParams;
  submissionId: string;
}): string {
  const { quizTitle, leadScore, notes, utm, submissionId } = params;

  let noteBody = `Quiz: ${quizTitle}\n`;
  noteBody += `Score: ${leadScore}\n`;

  if (notes) {
    noteBody += `Notes: ${notes}\n`;
  }

  // Add UTM info if present
  if (utm) {
    const utmParts: string[] = [];
    if (utm.source) utmParts.push(`source=${utm.source}`);
    if (utm.medium) utmParts.push(`medium=${utm.medium}`);
    if (utm.campaign) utmParts.push(`campaign=${utm.campaign}`);
    if (utm.content) utmParts.push(`content=${utm.content}`);
    if (utm.term) utmParts.push(`term=${utm.term}`);

    if (utmParts.length > 0) {
      noteBody += `UTM: ${utmParts.join(', ')}\n`;
    }
  }

  noteBody += `SubmissionId: ${submissionId}`;

  return noteBody;
}

/**
 * Associates a note to a contact.
 */
async function associateNoteToContact(
  accessToken: string,
  noteId: string,
  contactId: string
): Promise<void> {
  const response = await fetch(
    `https://api.hubapi.com/crm/v4/objects/note/${noteId}/associations/contact/${contactId}`,
    {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify([
        {
          associationCategory: 'HUBSPOT_DEFINED',
          associationTypeId: 202, // note_to_contact
        },
      ]),
    }
  );

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(
      `HubSpot note-to-contact association failed: ${response.status} - ${errorText}`
    );
  }
}

/**
 * Associates a note to a company.
 */
async function associateNoteToCompany(
  accessToken: string,
  noteId: string,
  companyId: string
): Promise<void> {
  const response = await fetch(
    `https://api.hubapi.com/crm/v4/objects/note/${noteId}/associations/company/${companyId}`,
    {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify([
        {
          associationCategory: 'HUBSPOT_DEFINED',
          associationTypeId: 190, // note_to_company
        },
      ]),
    }
  );

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(
      `HubSpot note-to-company association failed: ${response.status} - ${errorText}`
    );
  }
}

/**
 * Creates a HubSpot Note and associates it to Contact (and optionally Company).
 */
export async function createNote(params: {
  accessToken: string;
  contactId: string;
  companyId: string | null;
  quizTitle: string;
  leadScore: number | string;
  notes: string | null;
  utm?: UtmParams;
  submissionId: string;
}): Promise<void> {
  const { accessToken, contactId, companyId, quizTitle, leadScore, notes, utm, submissionId } =
    params;

  // Build note body using template from spec
  const noteBody = buildNoteBody({ quizTitle, leadScore, notes, utm, submissionId });

  // Create note
  const createNoteResponse = await fetch('https://api.hubapi.com/crm/v3/objects/notes', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      properties: {
        // hs_timestamp is required; accept ISO 8601 or epoch ms
        hs_timestamp: new Date().toISOString(),
        hs_note_body: noteBody,
      },
    }),
  });

  if (!createNoteResponse.ok) {
    const errorText = await createNoteResponse.text();
    throw new Error(`HubSpot note create failed: ${createNoteResponse.status} - ${errorText}`);
  }

  // Trust boundary: HubSpot API contract guarantees id field in successful create response
  // https://developers.hubspot.com/docs/api/crm/engagements/notes
  const noteData = (await createNoteResponse.json()) as HubSpotCreateResponse;
  const noteId = noteData.id;

  // Associate note to contact
  await associateNoteToContact(accessToken, noteId, contactId);

  // Associate note to company if present
  if (companyId) {
    await associateNoteToCompany(accessToken, noteId, companyId);
  }
}

/**
 * Associates a Contact to a Company in HubSpot.
 */
export async function associateContactToCompany(params: {
  accessToken: string;
  contactId: string;
  companyId: string;
}): Promise<void> {
  const { accessToken, contactId, companyId } = params;

  const response = await fetch(
    `https://api.hubapi.com/crm/v4/objects/contact/${contactId}/associations/company/${companyId}`,
    {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify([
        {
          associationCategory: 'HUBSPOT_DEFINED',
          associationTypeId: 1, // contact_to_company (Primary)
        },
      ]),
    }
  );

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(
      `HubSpot contact-to-company association failed: ${response.status} - ${errorText}`
    );
  }
}
