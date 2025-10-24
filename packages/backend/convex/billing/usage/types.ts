import { zid } from 'convex-helpers/server/zod';
import { z } from 'zod';
import type { PlanTier } from '../../types';

// Schema definitions (source of truth)

export const UsageEventTypeSchema = z.enum([
  'LEAD_CAPTURED',
  'PREVIEW_RESULT',
  'QUIZ_CREATE',
  'PROFILE_CREATE',
  'MAGIC_EDIT_PAGE',
  'MAGIC_EDIT_INLINE',
  'EDITOR_CHAT_TOOL',
]);

// Base schema for common fields across all consume() calls
const ConsumeArgsBaseSchema = z.object({
  userId: z.string(), // workos user id
  idempotencyKey: z.string(), // Required for all events
  forceFree: z.boolean().optional(), // Used by onboarding integration only
});

// Discriminated union by eventType with strict field requirements
export const ConsumeArgsSchema = z.discriminatedUnion('eventType', [
  // PROFILE_CREATE: only userId (+ common fields)
  ConsumeArgsBaseSchema.extend({
    eventType: z.literal('PROFILE_CREATE'),
  }),

  // QUIZ_CREATE: userId + businessProfileId
  ConsumeArgsBaseSchema.extend({
    eventType: z.literal('QUIZ_CREATE'),
    businessProfileId: zid('businessProfiles'),
  }),

  // All others: userId + businessProfileId + quizId
  ConsumeArgsBaseSchema.extend({
    eventType: z.literal('LEAD_CAPTURED'),
    businessProfileId: zid('businessProfiles'),
    quizId: zid('quizzes'),
  }),
  ConsumeArgsBaseSchema.extend({
    eventType: z.literal('PREVIEW_RESULT'),
    businessProfileId: zid('businessProfiles'),
    quizId: zid('quizzes'),
  }),
  ConsumeArgsBaseSchema.extend({
    eventType: z.literal('MAGIC_EDIT_PAGE'),
    businessProfileId: zid('businessProfiles'),
    quizId: zid('quizzes'),
  }),
  ConsumeArgsBaseSchema.extend({
    eventType: z.literal('MAGIC_EDIT_INLINE'),
    businessProfileId: zid('businessProfiles'),
    quizId: zid('quizzes'),
  }),
  ConsumeArgsBaseSchema.extend({
    eventType: z.literal('EDITOR_CHAT_TOOL'),
    businessProfileId: zid('businessProfiles'),
    quizId: zid('quizzes'),
  }),
]);

export const ConsumeResultSchema = z.object({
  eventType: UsageEventTypeSchema,
  aiCredits: z.number(),
  leads: z.number(),
  isFree: z.boolean(),
});

export const PlanUsageSchema = z.object({
  periodStart: z.number(),
  periodEnd: z.number(),
  aiCredits: z.object({
    used: z.number(),
    limit: z.number().nullable(),
  }),
  leads: z.object({
    used: z.number(),
    limit: z.number().nullable(),
  }),
  planTier: z.custom<PlanTier>(),
});

// Type exports (derived from schemas - single source of truth)

export type UsageEventType = z.infer<typeof UsageEventTypeSchema>;
export type ConsumeArgs = z.infer<typeof ConsumeArgsSchema>;
export type ConsumeResult = z.infer<typeof ConsumeResultSchema>;
export type PlanUsage = z.infer<typeof PlanUsageSchema>;
export type { PlanTier };
