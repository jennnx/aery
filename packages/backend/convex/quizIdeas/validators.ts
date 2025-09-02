import { z } from 'zod';
import { zodToConvex } from 'convex-helpers/server/zod';
import {
  OnboardingStepDataSchema,
  OnboardingStepDataInProgressSchema,
} from '@aery/types';

// Export Zod schemas for reuse server-side
export const userPreferencesZ = OnboardingStepDataSchema;
export const userPreferencesInProgressZ = OnboardingStepDataInProgressSchema;

// Convert to Convex validator for any existing call sites that expect `v.*` validator
export const userPreferencesValidator = zodToConvex(userPreferencesZ);

export type UserPreferences = z.infer<typeof userPreferencesZ>;

// =============================
// Ideation result schemas
// -----------------------------
export const ideationConceptZ = z
  .object({
    slot: z.enum(['best', 'runner_up', 'creative']),
    title: z.string().min(3),
    description: z.string().min(3),
    isDynamic: z.boolean(),
    // When isDynamic is true, this must be a short non-empty string.
    // Otherwise it must be null so callers can rely on presence/absence.
    dynamicDescription: z.string().min(1).nullable(),
    supportingStat: z.object({
      text: z.string().min(3),
      source: z.string().url(),
    }),
  })
  .superRefine((val, ctx) => {
    if (val.isDynamic) {
      if (
        val.dynamicDescription === null ||
        val.dynamicDescription.trim().length === 0
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['dynamicDescription'],
          message: 'dynamicDescription is required when isDynamic is true',
        });
      }
    } else if (val.dynamicDescription !== null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['dynamicDescription'],
        message: 'dynamicDescription must be null when isDynamic is false',
      });
    }
  });

export const ideationResultZ = z.object({
  concepts: z.array(ideationConceptZ).min(3).max(3),
});

export const ideationResultValidator = zodToConvex(ideationResultZ);
