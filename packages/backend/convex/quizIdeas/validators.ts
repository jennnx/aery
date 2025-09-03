import { z } from 'zod';
import { QuizTypeSchema } from '@aery/types';
import { zodOutputToConvex } from 'convex-helpers/server/zod';
import {
  OnboardingStepDataSchema,
  OnboardingStepDataInProgressSchema,
} from '@aery/types';

// Export Zod schemas for reuse server-side
export const userPreferencesZ = OnboardingStepDataSchema;
export const userPreferencesInProgressZ = OnboardingStepDataInProgressSchema;

// Convert to Convex validator for any existing call sites that expect `v.*` validator
export const userPreferencesValidator = zodOutputToConvex(userPreferencesZ);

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

export const ideationResultZ = z.object({
  concepts: z.array(ideationConceptZ).min(3).max(3),
});

export const ideationResultValidator = zodOutputToConvex(ideationResultZ);
