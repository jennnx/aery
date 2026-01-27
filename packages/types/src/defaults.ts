/**
 * Default values for quiz configuration
 */

import type { QuizTheme } from '.';

export const DEFAULT_RESULTS_MODEL = 'GEMINI_3_PRO';
export const DEFAULT_RESULTS_MODE = 'full' as const;

export const DEFAULT_OUTPUT_INSTRUCTIONS =
  'Generate a concise, value-first markdown report that explains where the quiz taker stands, highlights 2–4 key insights, and gives specific next steps that match the quiz’s promise.';

/** @deprecated Assistant logo is no longer used in the quiz UI. */
export const DEFAULT_ASSISTANT_LOGO = {
  type: 'sparkle',
} as const;

export const DEFAULT_BUSINESS_LOGO = {
  enabled: false,
  placement: 'top-left',
} as const;

export const DEFAULT_LEAD_SCORING = {
  mode: 'smart',
} as const;

export const DEFAULT_SOCIAL_PREVIEW_IMAGE_PATH = '/aery_logo_full.png';

export const DEFAULT_QUIZ_THEME = {
  primaryColor: '#4F46E5',
  primaryForegroundColor: '#FFFFFF',
  textColor: '#111827',
  backgroundColor: '#FFFFFF',
  fontFamily:
    'Inter, ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, "Apple Color Emoji", "Segoe UI Emoji"',
  fontScale: 'md' as const,
  spaceScale: [0.9],
  radius: 'md' as const,
} satisfies QuizTheme;
