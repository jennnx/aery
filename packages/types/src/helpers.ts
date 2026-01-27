/**
 * Helper functions for quiz types
 */

import { z } from 'zod';
import type {
  QuizDraftPayload,
  ResultsDocument,
  ResultsImage,
  ResultsLink,
  ResultsMode,
  ResultsModel,
} from '.';
import { HEX_COLOR_REGEX } from './constants';
import {
  DEFAULT_BUSINESS_LOGO,
  DEFAULT_LEAD_SCORING,
  DEFAULT_OUTPUT_INSTRUCTIONS,
  DEFAULT_QUIZ_THEME,
  DEFAULT_RESULTS_MODE,
  DEFAULT_RESULTS_MODEL,
} from './defaults';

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
  mode: ResultsMode;
  model: ResultsModel;
  summary?: string;
  hashForSummary?: string;
  outputInstructions: string;
  customInstructions: string;
  links: ResultsLink[];
  images: ResultsImage[];
  documents: ResultsDocument[];
} => ({
  mode: DEFAULT_RESULTS_MODE,
  model: DEFAULT_RESULTS_MODEL,
  outputInstructions: DEFAULT_OUTPUT_INSTRUCTIONS,
  customInstructions: '',
  links: [],
  images: [],
  documents: [],
});

export const createDefaultWelcomeScreen = () => ({
  enabled: false,
  title: 'Ready to get started?',
  subtitle: 'Take a quick quiz so we can personalize your recommendations.',
  ctaLabel: "Let's begin",
  image: null,
  layout: 'simple' as const,
});

/**
 * Create a minimal default config object.
 * Use this instead of manually constructing C objects to ensure all required fields are present.
 */
export const createDefaultConfig = (): QuizDraftPayload['C'] => ({
  theme: { ...DEFAULT_QUIZ_THEME },
  showProgress: true,
  displayAeryLogo: true,
  businessLogo: { ...DEFAULT_BUSINESS_LOGO },
  socialPreview: {},
  welcome: { enabled: true },
  leads: {
    scoring: { ...DEFAULT_LEAD_SCORING },
  },
});

/**
 * Create a minimal QuizDraftPayload with default values.
 * Useful for tests and initialization of new quizzes.
 */
export const createDefaultQuizDraft: () => QuizDraftPayload = () => ({
  Q: [],
  C: createDefaultConfig(),
  results: createDefaultResultsDraft(),
});
