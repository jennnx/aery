/**
 * Helper functions for quiz types
 */

import { z } from 'zod';
import type { QuizDraftPayload, ResultsImage, ResultsLink } from '.';
import { HEX_COLOR_REGEX } from './constants';
import { DEFAULT_QUIZ_THEME, DEFAULT_RESULTS_PROMPT } from './defaults';

export const hex = (label: string) =>
  z.string().regex(HEX_COLOR_REGEX, `${label} must be a hex color`);

export const createUserTemplateSchema = (allowed: ReadonlyArray<string>) =>
  z
    .string()
    .max(4000)
    .refine((s: string) => {
      const matches = [...s.matchAll(/\{([^}]+)\}/g)].map(m => m[1] ?? '');
      return matches.every(m => (allowed as ReadonlyArray<string>).includes(m));
    }, 'Unsupported placeholder detected in userTemplate');

export const createDefaultResultsDraft = (): {
  prompt: string;
  summary?: string;
  hashForSummary?: string;
  customInstructions: string;
  links: ResultsLink[];
  images: ResultsImage[];
} => ({
  prompt: DEFAULT_RESULTS_PROMPT,
  customInstructions: '',
  links: [],
  images: [],
});

export const createDefaultWelcomeScreen = () => ({
  enabled: false,
  title: 'Ready to get started?',
  subtitle: 'Take a quick quiz so we can personalize your recommendations.',
  ctaLabel: "Let's begin",
  image: null,
});

/**
 * Create a minimal QuizDraftPayload with default values.
 * Useful for tests and initialization of new quizzes.
 */
export const createDefaultQuizDraft: () => QuizDraftPayload = () => ({
  Q: [],
  C: {
    theme: { ...DEFAULT_QUIZ_THEME },
    showProgress: true,
    displayAeryLogo: true,
    assistantLogo: { type: 'sparkle' },
    welcome: { enabled: true },
  },
  results: createDefaultResultsDraft(),
});
