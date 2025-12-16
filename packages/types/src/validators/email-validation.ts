/**
 * Work email validation utilities.
 * Validates that an email is properly formatted and not from a free email provider.
 */

// Standard email regex - covers most valid email formats
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Common free email providers to block for work email validation
const FREE_EMAIL_DOMAINS = new Set([
  // Google
  'gmail.com',
  'googlemail.com',
  // Microsoft
  'hotmail.com',
  'outlook.com',
  'live.com',
  'msn.com',
  // Yahoo
  'yahoo.com',
  'yahoo.co.uk',
  'yahoo.fr',
  'yahoo.de',
  'yahoo.es',
  'yahoo.it',
  'ymail.com',
  // Apple
  'icloud.com',
  'me.com',
  'mac.com',
  // AOL
  'aol.com',
  // Other popular free providers
  'mail.com',
  'protonmail.com',
  'proton.me',
  'zoho.com',
  'yandex.com',
  'yandex.ru',
  'gmx.com',
  'gmx.de',
  'inbox.com',
  'fastmail.com',
  'tutanota.com',
  'mailinator.com',
  'guerrillamail.com',
  'tempmail.com',
]);

export type WorkEmailValidationResult = { valid: true } | { valid: false; error: string };

/**
 * Validates that a string is a properly formatted email address.
 */
export function isValidEmailFormat(email: string): boolean {
  return EMAIL_REGEX.test(email);
}

/**
 * Extracts the domain from an email address.
 * Returns null if the email format is invalid.
 */
export function extractEmailDomain(email: string): string | null {
  const atIndex = email.lastIndexOf('@');
  if (atIndex === -1) return null;
  return email.slice(atIndex + 1).toLowerCase();
}

/**
 * Checks if an email domain is a known free email provider.
 */
export function isFreeEmailDomain(domain: string): boolean {
  return FREE_EMAIL_DOMAINS.has(domain.toLowerCase());
}

/**
 * Validates that an email is a work email (properly formatted and not from a free provider).
 */
export function validateWorkEmail(email: string): WorkEmailValidationResult {
  // First check format
  if (!isValidEmailFormat(email)) {
    return { valid: false, error: 'Please enter a valid email address' };
  }

  // Extract and check domain
  const domain = extractEmailDomain(email);
  if (!domain) {
    return { valid: false, error: 'Please enter a valid email address' };
  }

  // Check if it's a free email provider
  if (isFreeEmailDomain(domain)) {
    return { valid: false, error: 'Please enter your work email address' };
  }

  return { valid: true };
}
