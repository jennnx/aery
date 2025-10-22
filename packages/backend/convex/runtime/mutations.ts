import { AnswerSchema } from '@aery/types';
import { zid } from 'convex-helpers/server/zod';
import stringify from 'fast-json-stable-stringify';
import { z } from 'zod';
import { computeHash } from '../quizzes/editor/lib';
import { zMutation } from '../utils/zod';

const CommonSubmissionArgs = {
  answers: z.array(z.union([AnswerSchema, z.null()])),
  resultMdx: z.string().min(1),
} as const;

const HostedSubmissionArgs = z.object({
  flow: z.literal('hosted'),
  releaseId: zid('quizReleases'),
  ...CommonSubmissionArgs,
});

const PreviewSubmissionArgs = z.object({
  flow: z.literal('preview'),
  draftId: zid('quizDrafts'),
  ...CommonSubmissionArgs,
});

const SubmissionArgs = z.discriminatedUnion('flow', [HostedSubmissionArgs, PreviewSubmissionArgs]);

export const storeSubmission = zMutation({
  args: { submission: SubmissionArgs },
  handler: async (
    ctx,
    { submission }
  ): Promise<undefined | { submissionPreview: string; quizId: string }> => {
    const canonicalAnswers = stringify(submission.answers);
    const answersHash = await computeHash(canonicalAnswers);

    const completedAt = Date.now();
    const startedAt = completedAt;
    const nQuestionsAnswered = submission.answers.reduce<number>(
      (count, answer) => (answer === null ? count : count + 1),
      0
    );

    if (submission.flow === 'hosted') {
      const release = await ctx.db.get(submission.releaseId);
      if (!release) {
        throw new Error('Release not found');
      }

      await ctx.db.insert('submissions', {
        quizId: release.quizId,
        releaseId: release._id,
        draftId: null,
        source: 'hosted',
        createdAt: completedAt,
        answers: submission.answers,
        answersHash,
        result: {
          renderedMarkdown: submission.resultMdx.trim(),
        },
        metrics: {
          startedAt,
          completedAt,
          durationMs: completedAt - startedAt,
          nQuestionsAnswered,
        },
      });
    } else {
      // Preview mode - don't save to DB, just return what it would look like
      const draft = await ctx.db.get(submission.draftId);
      if (!draft) {
        throw new Error('Draft not found');
      }

      const quiz = await ctx.db.get(draft.quizId);
      const previewSubmission = {
        quizId: draft.quizId,
        releaseId: quiz?.activeReleaseId ?? null,
        draftId: draft._id,
        source: 'preview' as const,
        createdAt: completedAt,
        answers: submission.answers,
        answersHash,
        result: {
          renderedMarkdown: submission.resultMdx.trim(),
        },
        metrics: {
          startedAt,
          completedAt,
          durationMs: completedAt - startedAt,
          nQuestionsAnswered,
        },
      };

      return {
        submissionPreview: stringify(previewSubmission),
        quizId: draft.quizId,
      };
    }
  },
});
