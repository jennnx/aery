import type { QuizDraftPayload } from '@aery/types';
import { faker } from '@faker-js/faker';
import z from 'zod';
import { internal } from '../_generated/api';
import type { ActionCtx } from '../_generated/server';
import type { Id } from '../types';
import { zInternalAction } from '../utils/zod';
import { SeedConfigSchema } from './config';
import { generateQuizPayload } from './generators/payload';
import { generateSeedBusinessProfileData } from './generators/profile';
import { generateQuizMetadata } from './generators/quiz_metadata';
import { generateSubmissionAndLead } from './generators/submission_lead';

const createAndInsertProfiles = async (ctx: ActionCtx, workosUserId: string, n: number) => {
  const profiles = Array.from({ length: n }).map(() =>
    generateSeedBusinessProfileData(workosUserId)
  );

  const ids: Id<'businessProfiles'>[] = [];

  for (const profile of profiles) {
    const result = await ctx.runMutation(internal.seed.mutations.insertBusinessProfile, {
      ...profile,
      workosUserId,
    });
    ids.push(result);
  }

  return ids;
};

const createQuizDraftAndRelease = async (
  ctx: ActionCtx,
  {
    userId,
    businessProfileId,
    nQuestions,
  }: {
    userId: string;
    businessProfileId: Id<'businessProfiles'>;
    nQuestions: number;
  }
): Promise<[Id<'quizzes'>, Id<'quizDrafts'>, Id<'quizReleases'>]> => {
  // Generate quiz metadata with unique slug
  const { title, purpose, slug: baseSlug } = generateQuizMetadata();

  // Add short random suffix to ensure slug uniqueness (4 alphanumeric chars)
  const randomSuffix = faker.string.alphanumeric(4).toLowerCase();
  const slug = `${baseSlug}-${randomSuffix}`;

  // Generate complete quiz payload
  const payload = generateQuizPayload(nQuestions);

  // Insert quiz
  const quizId = await ctx.runMutation(internal.seed.mutations.insertQuiz, {
    title,
    purpose,
    slug,
    businessProfileId,
    userId,
  });

  // Insert draft
  const draftId = await ctx.runMutation(internal.seed.mutations.insertDraft, {
    quizId,
    payload,
    userId,
  });

  // Insert release (version 1) and set as active
  const releaseId = await ctx.runMutation(internal.seed.mutations.insertRelease, {
    quizId,
    version: 1,
    payload,
    userId,
  });

  return [quizId, draftId, releaseId];
};

export const seedMockData = zInternalAction({
  args: {
    workosUserId: z.string(),
    config: z.optional(SeedConfigSchema),
  },
  handler: async (ctx, { workosUserId, config: rawConfig }) => {
    // check user exists
    const exists = await ctx.runQuery(internal.users.queries.userExists, { workosUserId });
    if (!exists) {
      throw new Error('Invalid workos user id');
    }

    // parse and apply defaults
    const {
      numProfiles,
      maxQuizzesPerProfile,
      minQuizzesPerProfile,
      maxSubmissionsPerQuiz,
      minSubmissionsPerQuiz,
      questionsPerQuiz,
    } = SeedConfigSchema.parse(rawConfig ?? {});

    const profileIds = await createAndInsertProfiles(ctx, workosUserId, numProfiles);

    for (const profileId of profileIds) {
      const nQuizzes = faker.number.int({ min: minQuizzesPerProfile, max: maxQuizzesPerProfile });

      for (let i = 0; i < nQuizzes; i++) {
        const [quizId, draftId, releaseId] = await createQuizDraftAndRelease(ctx, {
          userId: workosUserId,
          businessProfileId: profileId,
          nQuestions: questionsPerQuiz,
        });

        // Get the quiz payload to extract questions for answer generation
        const draft = await ctx.runQuery(internal.seed.queries.getDraft, { draftId });
        if (!draft) {
          throw new Error(`Draft ${draftId} not found`);
        }

        // Extract questions from the payload
        const questions = (draft.payload as QuizDraftPayload).Q;

        const nSubmissions = faker.number.int({
          min: minSubmissionsPerQuiz,
          max: maxSubmissionsPerQuiz,
        });

        // Generate submissions and leads
        for (let j = 0; j < nSubmissions; j++) {
          const [submissionData, leadData] = generateSubmissionAndLead(
            questions,
            quizId,
            releaseId,
            profileId
          );

          // Insert submission
          const submissionId = await ctx.runMutation(internal.seed.mutations.insertSubmission, {
            ...submissionData,
          });

          // Insert lead (replace placeholder submissionId with actual)
          await ctx.runMutation(internal.seed.mutations.insertLead, {
            ...leadData,
            submissionId,
          });
        }
      }
    }

    console.log('Seed data generation complete!');
  },
});
