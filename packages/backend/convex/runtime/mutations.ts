import { AnswerSchema } from '@aery/types';
import { zid } from 'convex-helpers/server/zod';
import stringify from 'fast-json-stable-stringify';
import { z } from 'zod';
import type { Doc } from '../_generated/dataModel';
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

export const storeSubmission = zMutation({
  args: { submission: HostedSubmissionArgs },
  handler: async (ctx, { submission }): Promise<undefined> => {
    const release = await ctx.db.get(submission.releaseId);
    if (!release) {
      throw new Error('Release not found');
    }

    await ctx.db.insert('submissions', {
      quizId: release.quizId,
      releaseId: release._id,
      draftId: null,
      source: 'hosted',
      answers: submission.answers,
      markdownResult: submission.resultMdx.trim(),
    });
  },
});

export const previewStoreSubmission = zMutation({
  args: { submission: PreviewSubmissionArgs },
  handler: async (ctx, { submission }): Promise<{ submissionPreview: string; quizId: string }> => {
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
      answers: submission.answers,
      markdownResult: submission.resultMdx.trim(),
    } satisfies Omit<Doc<'submissions'>, '_id' | '_creationTime'>;

    return {
      submissionPreview: stringify(previewSubmission),
      quizId: draft.quizId,
    };
  },
});
