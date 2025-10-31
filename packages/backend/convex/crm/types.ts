/**
 * Shared types for CRM sync operations.
 * Single source of truth to avoid duplication across CRM providers.
 */

/**
 * UTM parameter type shared across all CRM sync functions.
 */
export type UtmParams = {
  source?: string;
  medium?: string;
  campaign?: string;
  content?: string;
  term?: string;
};
