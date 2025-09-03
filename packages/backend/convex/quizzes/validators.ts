import { z } from 'zod';
import { v } from 'convex/values';
import { QuizDraftPayloadSchema } from '@aery/types';

// Zod schema re-export (useful for server-side parsing when needed)
// For Convex validation, allow arbitrary metadata (Zod passthrough
// cannot be represented in Convex validators). Map to z.any() when used in Convex.
export const quizDraftPayloadZ = QuizDraftPayloadSchema.extend({
  metadata: z.record(z.string(), z.unknown()).optional(),
});

// Convex validator for quiz type. Keep in sync with QuizTypeSchema in @aery/types.
export const quizTypeV = v.union(
  v.literal('assessment-benchmark'),
  v.literal('diagnostic'),
  v.literal('product-plan-matcher'),
  v.literal('eligibility'),
  v.literal('personality-quiz'),
  v.literal('calculator-estimator')
);
