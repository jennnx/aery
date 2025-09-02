import type { QuizDraftPayload, CustomField } from '@aery/types';

export type LeadGateFields = Array<
  'email' | 'firstName' | 'lastName' | 'fullName' | 'phone' | 'address'
>;
export type LeadGateConfig = {
  enabled: boolean;
  required: boolean;
  fields: LeadGateFields;
  leadGateShowBeforeIndex: number | null;
  marketingConsent?: { label: string; required: boolean };
  privacyLink?: string;
  formText: string;
  customFields?: Array<CustomField>;
};

const ALLOWED_FIELD_SET: ReadonlySet<LeadGateFields[number]> = new Set([
  'email',
  'firstName',
  'lastName',
  'fullName',
  'phone',
  'address',
]);

function sanitizeFields(fields: unknown): LeadGateFields {
  if (!Array.isArray(fields)) return [];
  const unique: Array<LeadGateFields[number]> = [];
  for (const f of fields) {
    if (typeof f !== 'string') continue;
    if (!ALLOWED_FIELD_SET.has(f as LeadGateFields[number])) continue;
    if (!unique.includes(f as LeadGateFields[number])) {
      unique.push(f as LeadGateFields[number]);
    }
  }
  return unique as LeadGateFields;
}

function coerceIndex(raw: unknown): number | null {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return null;
  return Math.max(0, Math.floor(raw));
}

export function getLeadGateConfig(
  draft: QuizDraftPayload | null
): LeadGateConfig {
  const lg = draft?.C?.leadGate as Partial<LeadGateConfig> | undefined;
  const idx = coerceIndex(lg?.leadGateShowBeforeIndex);
  return {
    enabled: lg?.enabled ?? false,
    required: lg?.required ?? false,
    fields: sanitizeFields(lg?.fields),
    leadGateShowBeforeIndex: idx,
    marketingConsent: lg?.marketingConsent,
    privacyLink: lg?.privacyLink,
    formText: lg?.formText ?? 'Enter your information to see your results',
    customFields: Array.isArray(lg?.customFields) ? lg?.customFields : [],
  };
}
