import { v } from 'convex/values';

// Convex validator for quiz type. Keep in sync with QuizTypeSchema in @aery/types.
export const quizTypeV = v.union(
  v.literal('assessment-benchmark'),
  v.literal('diagnostic'),
  v.literal('product-plan-matcher'),
  v.literal('eligibility'),
  v.literal('personality-quiz'),
  v.literal('calculator-estimator')
);
