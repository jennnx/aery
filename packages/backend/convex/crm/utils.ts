/**
 * CRM sync utility functions.
 * Implements domain extraction and freemail detection per crm.md spec.
 */

/**
 * Extracts domain from email address.
 * Returns null if email is invalid.
 *
 * Examples:
 * - "user@example.com" -> "example.com"
 * - "invalid" -> null
 * - null -> null
 */
export function domainFrom(email: string | null | undefined): string | null {
  if (!email) return null;
  const m = email.toLowerCase().match(/^[^@]+@([^@]+\.[^@]+)$/);
  return m?.[1] ?? null;
}

/**
 * Common freemail providers (90% coverage).
 * Per crm.md specification.
 */
const FREEMAIL = new Set([
  'gmail.com',
  'yahoo.com',
  'outlook.com',
  'hotmail.com',
  'icloud.com',
  'aol.com',
  'proton.me',
  'protonmail.com',
  'yandex.com',
  'mail.com',
  'zoho.com',
  'qq.com',
  '163.com',
  'gmx.com',
]);

/**
 * Checks if domain is a freemail provider.
 * Returns true if domain is null/undefined or in freemail list.
 */
export function isFreemail(domain: string | null | undefined): boolean {
  if (!domain) return true;
  return FREEMAIL.has(domain);
}

/**
 * Checks if email has a business domain (not freemail).
 */
export function hasBusinessEmail(email?: string | null): boolean {
  const d = domainFrom(email || '');
  return !!email && !!d && !isFreemail(d);
}
