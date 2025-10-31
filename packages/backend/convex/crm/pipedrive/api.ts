/**
 * Pipedrive API wrappers for CRM operations.
 * All functions use Pipedrive REST API via fetch().
 */

import { z } from 'zod';
import { internal } from '../../_generated/api';
import type { ActionCtx } from '../../_generated/server';
import type { LeadPii } from '../../runtime/types';
import type { LeadSyncContext } from '../queries';
import type { UtmParams } from '../types';
import { domainFrom, hasBusinessEmail } from '../utils';
import { ensureFreshPipedriveToken } from './utils';

/**
 * Zod schemas for Pipedrive API responses.
 * Validates external API data at trust boundaries.
 */
const PipedriveSearchResponseSchema = z.object({
  success: z.boolean(),
  data: z
    .object({
      items: z.array(
        z.object({
          item: z
            .object({
              id: z.number(),
            })
            .passthrough(), // Allow additional fields
        })
      ),
    })
    .optional(),
});

const PipedriveCreateResponseSchema = z.object({
  success: z.boolean(),
  data: z
    .object({
      id: z.number(),
    })
    .optional(),
});

/**
 * Main Pipedrive sync orchestrator.
 * Implements the full V1 sync flow per tasks/pipedrive.md.
 */
export const syncLeadToPipedrive = async (ctx: ActionCtx, context: LeadSyncContext) => {
  try {
    // 1. Get fresh access token and cached custom field keys
    const { accessToken, customFieldKeys } = await ensureFreshPipedriveToken(
      ctx,
      context.businessProfileId,
      context.quizOwnerId
    );

    // 2. Get PII (type-safe via LeadSyncContext schema using LeadProcessingOutputSchema.shape.pii)
    const pii = context.lead.pii;

    // 3. Skip if no email (cannot sync without email)
    if (!pii.email) {
      await ctx.runMutation(internal.crm.pipedrive.mutations._updatePipedriveSyncStatus, {
        leadId: context.lead._id,
        status: {
          status: 'error',
          lastError: 'No email provided - cannot sync to Pipedrive',
          lastSyncAt: Date.now(),
        },
      });
      return { success: false, reason: 'no_email' };
    }

    // 4. Decide if we should create an organization
    const shouldCreateOrganization =
      hasBusinessEmail(pii.email) && !!pii.companyName && pii.companyName.trim().length > 0;

    let organizationId: number | null = null;

    // 5. If rules pass, upsert Organization first
    if (shouldCreateOrganization) {
      organizationId = await upsertOrganization({
        accessToken,
        email: pii.email,
        companyName: pii.companyName ?? '',
        orgFieldKeys: customFieldKeys.org,
      });
    }

    // 6. Upsert Person (with org association if org was created)
    const personId = await upsertPerson({
      accessToken,
      pii,
      leadScore: context.lead.leadScore,
      quizTitle: context.quiz.title,
      submissionId: context.submission._id,
      utm: context.sessionMeta?.utm,
      organizationId,
      personFieldKeys: customFieldKeys.person,
    });

    // 7. Create Note with context
    await createNote({
      accessToken,
      personId,
      organizationId,
      quizTitle: context.quiz.title,
      leadScore: context.lead.leadScore,
      notes: context.lead.notes ?? null,
      utm: context.sessionMeta?.utm,
      submissionId: context.submission._id,
    });

    // 8. Update sync status
    await ctx.runMutation(internal.crm.pipedrive.mutations._updatePipedriveSyncStatus, {
      leadId: context.lead._id,
      status: {
        status: 'ok',
        personId: personId.toString(),
        organizationId: organizationId?.toString() ?? null,
        lastSyncAt: Date.now(),
      },
    });

    return { success: true, personId, organizationId };
  } catch (error) {
    // Handle errors and update sync status
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';

    await ctx.runMutation(internal.crm.pipedrive.mutations._updatePipedriveSyncStatus, {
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
 * Builds custom fields object using cached field keys.
 */
function buildCustomFieldsObject(params: {
  leadScore: number | string;
  quizTitle: string;
  submissionId: string;
  utm?: UtmParams;
  fieldKeys: Record<string, string>;
}): Record<string, string | number | null> {
  const { leadScore, quizTitle, submissionId, utm, fieldKeys } = params;

  const customFields: Record<string, string | number | null> = {};

  // Add Aery fields using cached keys
  if (fieldKeys.aery_last_quiz_title) {
    customFields[fieldKeys.aery_last_quiz_title] = quizTitle;
  }
  if (fieldKeys.aery_last_submission_id) {
    customFields[fieldKeys.aery_last_submission_id] = submissionId;
  }

  // Handle lead score (mutually exclusive: num OR label)
  if (typeof leadScore === 'number') {
    if (fieldKeys.aery_lead_score_num) {
      customFields[fieldKeys.aery_lead_score_num] = leadScore;
    }
    if (fieldKeys.aery_lead_score_label) {
      customFields[fieldKeys.aery_lead_score_label] = ''; // Clear label
    }
  } else {
    if (fieldKeys.aery_lead_score_label) {
      customFields[fieldKeys.aery_lead_score_label] = leadScore;
    }
    if (fieldKeys.aery_lead_score_num) {
      // Clearing numeric property must use null (empty string 400s)
      customFields[fieldKeys.aery_lead_score_num] = null; // Clear num
    }
  }

  // Add UTM fields if present and keys exist
  if (utm?.source && fieldKeys.aery_utm_source) {
    customFields[fieldKeys.aery_utm_source] = utm.source;
  }
  if (utm?.medium && fieldKeys.aery_utm_medium) {
    customFields[fieldKeys.aery_utm_medium] = utm.medium;
  }
  if (utm?.campaign && fieldKeys.aery_utm_campaign) {
    customFields[fieldKeys.aery_utm_campaign] = utm.campaign;
  }
  if (utm?.content && fieldKeys.aery_utm_content) {
    customFields[fieldKeys.aery_utm_content] = utm.content;
  }
  if (utm?.term && fieldKeys.aery_utm_term) {
    customFields[fieldKeys.aery_utm_term] = utm.term;
  }

  return customFields;
}

/**
 * Searches for existing Pipedrive person by email.
 */
async function searchPersonByEmail(
  accessToken: string,
  email: string
): Promise<z.infer<typeof PipedriveSearchResponseSchema>> {
  const url = new URL('https://api.pipedrive.com/v1/persons/search');
  url.searchParams.set('term', email);
  url.searchParams.set('fields', 'email');
  url.searchParams.set('exact_match', 'true');

  const response = await fetch(url.toString(), {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Pipedrive person search failed: ${response.status} - ${errorText}`);
  }

  const json = await response.json();
  const result = PipedriveSearchResponseSchema.safeParse(json);

  if (!result.success) {
    throw new Error(`Invalid Pipedrive API response for person search: ${result.error.message}`);
  }

  return result.data;
}

/**
 * Updates an existing Pipedrive person.
 */
async function updatePerson(
  accessToken: string,
  personId: number,
  properties: Record<string, unknown>
): Promise<void> {
  const response = await fetch(`https://api.pipedrive.com/v1/persons/${personId}`, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(properties),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Pipedrive person update failed: ${response.status} - ${errorText}`);
  }
}

/**
 * Creates a new Pipedrive person.
 */
async function createPerson(
  accessToken: string,
  pii: LeadPii,
  customFields: Record<string, string | number | null>,
  organizationId: number | null
): Promise<number> {
  // Build core properties
  const properties: Record<string, unknown> = {};

  // Name (Pipedrive requires this field)
  if (pii.name) {
    properties.name = pii.name;
  } else if (pii.fullName) {
    properties.name = pii.fullName;
  } else if (pii.firstName && pii.lastName) {
    properties.name = `${pii.firstName} ${pii.lastName}`;
  } else if (pii.firstName) {
    properties.name = pii.firstName;
  } else if (pii.lastName) {
    properties.name = pii.lastName;
  } else if (pii.email) {
    // Fallback: use email prefix (before @) as name
    properties.name = pii.email.split('@')[0];
  } else {
    throw new Error('Cannot create Pipedrive person: name and email are both missing');
  }

  // Email (array format)
  if (pii.email) {
    properties.email = [{ value: pii.email, primary: true }];
  }

  // Phone (array format)
  if (pii.phone) {
    properties.phone = [{ value: pii.phone, primary: true }];
  }

  // Organization association
  if (organizationId !== null) {
    properties.org_id = organizationId;
  }

  // For creates, omit null-valued custom fields (clears only apply to updates)
  const filteredCustomFields = Object.fromEntries(
    Object.entries(customFields).filter(([, v]) => v !== null)
  );

  const response = await fetch('https://api.pipedrive.com/v1/persons', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      ...properties,
      ...filteredCustomFields,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Pipedrive person create failed: ${response.status} - ${errorText}`);
  }

  const json = await response.json();
  const result = PipedriveCreateResponseSchema.safeParse(json);

  if (!result.success) {
    throw new Error(`Invalid Pipedrive API response for person create: ${result.error.message}`);
  }

  if (!result.data.success || !result.data.data) {
    throw new Error('Pipedrive person create returned unsuccessful response');
  }

  return result.data.data.id;
}

/**
 * Upserts a Pipedrive Person by email.
 * Implements idempotency via aery_last_submission_id check.
 * Returns the Person ID.
 */
export async function upsertPerson(params: {
  accessToken: string;
  pii: LeadPii;
  leadScore: number | string;
  quizTitle: string;
  submissionId: string;
  utm?: UtmParams;
  organizationId: number | null;
  personFieldKeys: Record<string, string>;
}): Promise<number> {
  const {
    accessToken,
    pii,
    leadScore,
    quizTitle,
    submissionId,
    utm,
    organizationId,
    personFieldKeys,
  } = params;

  if (!pii.email) {
    throw new Error('Email is required for person upsert');
  }

  // Build custom fields using cached keys
  const customFields = buildCustomFieldsObject({
    leadScore,
    quizTitle,
    submissionId,
    utm,
    fieldKeys: personFieldKeys,
  });

  // Search for existing person by email
  const searchData = await searchPersonByEmail(accessToken, pii.email);

  // Check idempotency
  if (searchData.success && searchData.data?.items && searchData.data.items.length > 0) {
    const existingPerson = searchData.data.items[0]?.item;
    if (!existingPerson) {
      throw new Error('Unexpected: person search returned empty result');
    }

    // Check idempotency via custom field
    const submissionIdKey = personFieldKeys.aery_last_submission_id;
    if (submissionIdKey && existingPerson[submissionIdKey] === submissionId) {
      // Idempotency: same submission, no-op
      return existingPerson.id;
    }

    // Update existing person (merge policy: only overwrite aery_* fields and org association)
    const updateProps: Record<string, unknown> = {
      ...customFields,
    };

    // Update org association if provided
    if (organizationId !== null) {
      updateProps.org_id = organizationId;
    }

    await updatePerson(accessToken, existingPerson.id, updateProps);
    return existingPerson.id;
  }

  // Create new person
  return createPerson(accessToken, pii, customFields, organizationId);
}

/**
 * Searches for existing Pipedrive organization by domain (via custom field).
 */
async function searchOrganizationByDomain(
  accessToken: string,
  domain: string,
  domainFieldKey: string
): Promise<number | null> {
  const url = new URL('https://api.pipedrive.com/v1/organizations/search');
  url.searchParams.set('term', domain);
  url.searchParams.set('fields', 'custom_fields');

  const response = await fetch(url.toString(), {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Pipedrive organization search failed: ${response.status} - ${errorText}`);
  }

  const json = await response.json();
  const result = PipedriveSearchResponseSchema.safeParse(json);

  if (!result.success) {
    throw new Error(
      `Invalid Pipedrive API response for organization search: ${result.error.message}`
    );
  }

  if (!result.data.success || !result.data.data?.items) {
    return null;
  }

  // Filter results to match exact domain in custom field
  for (const item of result.data.data.items) {
    const org = item.item;
    if (org[domainFieldKey] === domain) {
      return org.id;
    }
  }

  return null;
}

/**
 * Creates a new Pipedrive organization.
 */
async function createOrganization(
  accessToken: string,
  companyName: string,
  domain: string,
  domainFieldKey: string
): Promise<number> {
  const properties: Record<string, unknown> = {
    name: companyName,
  };

  // Add domain via custom field
  if (domainFieldKey) {
    properties[domainFieldKey] = domain;
  }

  const response = await fetch('https://api.pipedrive.com/v1/organizations', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(properties),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Pipedrive organization create failed: ${response.status} - ${errorText}`);
  }

  const json = await response.json();
  const result = PipedriveCreateResponseSchema.safeParse(json);

  if (!result.success) {
    throw new Error(
      `Invalid Pipedrive API response for organization create: ${result.error.message}`
    );
  }

  if (!result.data.success || !result.data.data) {
    throw new Error('Pipedrive organization create returned unsuccessful response');
  }

  return result.data.data.id;
}

/**
 * Upserts a Pipedrive Organization by domain.
 * Returns the Organization ID.
 */
export async function upsertOrganization(params: {
  accessToken: string;
  email: string;
  companyName: string;
  orgFieldKeys: Record<string, string>;
}): Promise<number> {
  const { accessToken, email, companyName, orgFieldKeys } = params;

  // Extract domain from email
  const domain = domainFrom(email);
  if (!domain) {
    throw new Error('Cannot extract domain from email');
  }

  // Get domain field key
  const domainFieldKey = orgFieldKeys.domain;
  if (!domainFieldKey) {
    console.error(
      '[Pipedrive] Domain field key missing. Available org keys:',
      Object.keys(orgFieldKeys)
    );
    throw new Error(
      'Domain field key not found in cache. Custom fields may not have been created during OAuth. Please disconnect and reconnect Pipedrive integration.'
    );
  }

  // Search for existing organization by domain
  const existingOrgId = await searchOrganizationByDomain(accessToken, domain, domainFieldKey);

  // If organization exists, return existing ID (no update in V1)
  if (existingOrgId) {
    return existingOrgId;
  }

  // Create new organization
  return createOrganization(accessToken, companyName, domain, domainFieldKey);
}

/**
 * Builds note content from template.
 */
function buildNoteContent(params: {
  quizTitle: string;
  leadScore: number | string;
  notes: string | null;
  utm?: UtmParams;
  submissionId: string;
}): string {
  const { quizTitle, leadScore, notes, utm, submissionId } = params;

  let content = `<p><strong>Quiz:</strong> ${quizTitle}</p>`;
  content += `<p><strong>Score:</strong> ${leadScore}</p>`;

  if (notes) {
    content += `<p><strong>Notes:</strong> ${notes}</p>`;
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
      content += `<p><strong>UTM:</strong> ${utmParts.join(', ')}</p>`;
    }
  }

  content += `<p><strong>SubmissionId:</strong> ${submissionId}</p>`;

  return content;
}

/**
 * Creates a Pipedrive Note and associates it to Person (and optionally Organization).
 */
export async function createNote(params: {
  accessToken: string;
  personId: number;
  organizationId: number | null;
  quizTitle: string;
  leadScore: number | string;
  notes: string | null;
  utm?: UtmParams;
  submissionId: string;
}): Promise<void> {
  const { accessToken, personId, organizationId, quizTitle, leadScore, notes, utm, submissionId } =
    params;

  // Build note content using template from spec
  const content = buildNoteContent({ quizTitle, leadScore, notes, utm, submissionId });

  // Create note with associations (Pipedrive allows passing person_id and org_id directly)
  const body: Record<string, unknown> = {
    content,
    person_id: personId,
  };

  if (organizationId !== null) {
    body.org_id = organizationId;
  }

  const response = await fetch('https://api.pipedrive.com/v1/notes', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Pipedrive note create failed: ${response.status} - ${errorText}`);
  }
}
