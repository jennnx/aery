import type { CustomField, QuizDraftPayload } from '@aery/types';

export type LeadFields = Array<
  'email' | 'firstName' | 'lastName' | 'fullName' | 'phone' | 'address'
>;
export type LeadConfig = {
  fields: LeadFields;
  marketingConsent?: { label: string; required: boolean };
  privacyLink?: string;
  customFields?: Array<CustomField>;
};

const ALLOWED_FIELD_SET: ReadonlySet<LeadFields[number]> = new Set([
  'email',
  'firstName',
  'lastName',
  'fullName',
  'phone',
  'address',
]);

function sanitizeFields(fields: unknown): LeadFields {
  if (!Array.isArray(fields)) return [];
  const unique: Array<LeadFields[number]> = [];
  for (const f of fields) {
    if (typeof f !== 'string') continue;
    if (!ALLOWED_FIELD_SET.has(f as LeadFields[number])) continue;
    if (!unique.includes(f as LeadFields[number])) {
      unique.push(f as LeadFields[number]);
    }
  }
  return unique as LeadFields;
}

export function getLeadConfig(draft: QuizDraftPayload | null): LeadConfig {
  const lead = draft?.C?.lead as Partial<LeadConfig> | undefined;
  return {
    fields: sanitizeFields(lead?.fields),
    marketingConsent: lead?.marketingConsent,
    privacyLink: lead?.privacyLink,
    customFields: Array.isArray(lead?.customFields) ? lead.customFields : [],
  };
}
