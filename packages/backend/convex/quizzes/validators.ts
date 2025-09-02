import { zodToConvex } from 'convex-helpers/server/zod';
import { z } from 'zod';
import { QuizDraftPayloadSchema } from '@aery/types';

// Zod schema re-export (useful for server-side parsing when needed)
// For Convex validation, allow arbitrary metadata (Zod passthrough
// cannot be represented in Convex validators). Map to z.any().
export const quizDraftPayloadZ = QuizDraftPayloadSchema.extend({
  metadata: z.record(z.string(), z.unknown()).optional(),
});

// Convex-compatible validator derived from the Zod schema
export const quizDraftPayloadValidator = zodToConvex(quizDraftPayloadZ);
