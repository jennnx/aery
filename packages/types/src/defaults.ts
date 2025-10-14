/**
 * Default values for quiz configuration
 */

import type { QuizTheme } from '.';

export const DEFAULT_RESULTS_PROMPT = [
  '<result_request>',
  "Summarize the respondent's answers and deliver a personalized takeaway.",
  '</result_request>',
  '',
  '<output_length>Provide a balanced response: two concise paragraphs plus three action items.</output_length>',
  '',
  "<tone>Professional yet encouraging. Avoid hype; stay grounded in the respondent's context.</tone>",
  '',
  '<structure>',
  '  <summary>Capture the primary insight revealed by their answers.</summary>',
  '  <insights>Highlight up to three supporting insights with short labels.</insights>',
  '  <next_steps>Offer concrete next steps or resources, formatted as bullet points.</next_steps>',
  '</structure>',
].join('\n');

export const DEFAULT_ASSISTANT_LOGO = {
  type: 'sparkle',
} as const;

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

export const DEFAULT_WELCOME_IMAGE_FIT = 'cover' as const;
