import { z } from 'zod';
import { v } from 'convex/values';
import {
  OnboardingStepDataSchema,
  OnboardingStepDataInProgressSchema,
  QuizTypeSchema,
} from '@aery/types';
import { quizTypeV } from '../quizzes/validators';

// Export Zod schemas for reuse server-side
export const userPreferencesZ = OnboardingStepDataSchema;
export const userPreferencesInProgressZ = OnboardingStepDataInProgressSchema;

/**
 * Convex validator matching `userPreferencesZ`.
 * Keep this in sync with the Zod schema above.
 */
export const userPreferencesV = v.object({
  businessProfileId: v.id('businessProfiles'),
  primaryGoal: v.string(),
  additionalRequests: v.optional(v.string()),
});

export type UserPreferences = z.infer<typeof userPreferencesZ>;

// =============================
// Ideation result schemas
// -----------------------------
export const ideationConceptZ = z.object({
  slot: z.enum(['best', 'runner_up', 'creative']),
  title: z.string().min(3),
  description: z.string().min(3),
  quizType: QuizTypeSchema,
  supportingStat: z.object({
    text: z.string().min(3),
    source: z.string().url(),
  }),
});

const ideationConceptV = v.object({
  slot: v.union(
    v.literal('best'),
    v.literal('runner_up'),
    v.literal('creative')
  ),
  title: v.string(),
  description: v.string(),
  quizType: quizTypeV,
  supportingStat: v.object({
    text: v.string(),
    source: v.string(),
  }),
});

export const ideationResultZ = z.object({
  concepts: z.array(ideationConceptZ).min(3).max(3),
});

/**
 * Convex validator matching `ideationResultZ`.
 * Keep this in sync with the Zod schema above.
 */
export const ideationResultV = v.object({
  concepts: v.array(ideationConceptV),
});
