import { AnswerSchema } from '@aery/types';
import { zid } from 'convex-helpers/server/zod';
import { z } from 'zod';
import { zMutation } from '../utils/zod';

/**
 * Records a quiz submission after a user completes a quiz and receives their result.
 * This mutation is called exactly once when a valid MDX result is generated.
 *
 * Args:
 * - releaseId: The ID of the quiz release (for runtime/hosted flow)
 * - quizId: The ID of the quiz (for preview flow)
 * - answers: Array of user's answers to quiz questions
 * - resultMdx: The generated MDX string for the personalized result
 *
 * At least one of releaseId or quizId must be provided.
 *
 * Note: This is a public mutation (no auth) as it's triggered by anonymous quiz takers.
 */
export const recordSubmission = zMutation({
  args: {
    releaseId: zid('quizReleases').optional(),
    quizId: zid('quizzes').optional(),
    answers: z.array(z.union([AnswerSchema, z.null()])),
    resultMdx: z.string(),
  },
  returns: z.object({
    releaseId: zid('quizReleases').optional(),
    quizId: zid('quizzes').optional(),
    answers: z.array(z.union([AnswerSchema, z.null()])),
    resultMdx: z.string(),
  }),
  handler: async (_ctx, args) => {
    // For now, just echo back the arguments
    // TODO: Implement actual submission logic (parse results, score lead, store in db)
    return {
      releaseId: args.releaseId,
      quizId: args.quizId,
      answers: args.answers,
      resultMdx: args.resultMdx,
    };
  },
});
