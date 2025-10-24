/**
 * PII field types that can exist in leads
 */
export type PIIField =
  | 'fullName'
  | 'firstName'
  | 'lastName'
  | 'email'
  | 'companyName'
  | 'phone'
  | 'address'
  | 'name'
  | 'other';

/**
 * Preferred display order for PII columns
 */
const PII_FIELD_ORDER: PIIField[] = [
  'email',
  'fullName',
  'firstName',
  'lastName',
  'companyName',
  'phone',
  'address',
  'name',
  'other',
];

/**
 * Human-readable labels for PII fields
 */
export const PII_FIELD_LABELS: Record<PIIField, string> = {
  fullName: 'Name',
  firstName: 'First Name',
  lastName: 'Last Name',
  email: 'Email',
  companyName: 'Company',
  phone: 'Phone',
  address: 'Address',
  name: 'Name',
  other: 'Other',
};

/**
 * Detects which PII fields are present in the current page of leads.
 * Returns fields in preferred display order.
 *
 * @param leads - Array of leads with PII data
 * @returns Array of PII field names that exist in at least one lead
 */
export function detectPIIColumns(
  leads: Array<{ pii: Record<string, string | undefined> }>
): PIIField[] {
  const fieldsPresent = new Set<PIIField>();

  for (const lead of leads) {
    for (const field of PII_FIELD_ORDER) {
      if (lead.pii[field]) {
        fieldsPresent.add(field);
      }
    }
  }

  // Return in display order
  return PII_FIELD_ORDER.filter(field => fieldsPresent.has(field));
}
