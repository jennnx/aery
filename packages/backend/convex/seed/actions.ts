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
      minSessionsPerQuiz,
      maxSessionsPerQuiz,
      startRate,
      completionRate,
      embedShare,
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

        // Generate submissions and leads (each with a corresponding completed session)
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

          // Create a matching session (hosted or embed) with start + complete
          const isEmbed = faker.datatype.boolean({ probability: embedShare });
          const startedAt = Date.now() - faker.number.int({ min: 5_000, max: 300_000 });
          const completedAt = Date.now();
          const resultGenerationMs = faker.number.int({ min: 400, max: 6_000 });
          await ctx.runMutation(internal.seed.mutations.insertSession, {
            quizId,
            releaseId,
            source: isEmbed ? 'embed' : 'hosted',
            startedAt,
            completedAt,
            resultGenerationMs,
            referrer: isEmbed ? 'https://example.com/blog' : 'https://quiz.tryaery.com',
            embedHost: isEmbed ? 'example.com' : undefined,
            userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36',
          });

          // Create a unique impression for the device (stable hash surrogate)
          const deviceHash = faker.string.alphanumeric(32);
          await ctx.runMutation(internal.seed.mutations.insertImpression, {
            quizId,
            deviceIdHash: deviceHash,
          });
        }

        // Add additional sessions (impressions/starts/completions) not tied to submissions
        const targetSessions = faker.number.int({
          min: Math.max(minSessionsPerQuiz, nSubmissions),
          max: Math.max(maxSessionsPerQuiz, nSubmissions),
        });
        const extraSessions = Math.max(0, targetSessions - nSubmissions);
        for (let k = 0; k < extraSessions; k++) {
          const isEmbed = faker.datatype.boolean({ probability: embedShare });
          const hasStarted = faker.datatype.boolean({ probability: startRate });
          const hasCompleted = hasStarted
            ? faker.datatype.boolean({ probability: completionRate })
            : false;
          const baseTs = Date.now() - faker.number.int({ min: 60_000, max: 3_600_000 });
          const startedAt = hasStarted ? baseTs : undefined;
          const completedAt = hasCompleted
            ? baseTs + faker.number.int({ min: 10_000, max: 600_000 })
            : undefined;
          const resultGenerationMs = hasCompleted
            ? faker.number.int({ min: 400, max: 8_000 })
            : undefined;
          await ctx.runMutation(internal.seed.mutations.insertSession, {
            quizId,
            releaseId,
            source: isEmbed ? 'embed' : 'hosted',
            startedAt,
            completedAt,
            resultGenerationMs,
            referrer: isEmbed ? 'https://example.com/blog' : 'https://quiz.tryaery.com',
            embedHost: isEmbed ? 'example.com' : undefined,
            userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
          });

          // Also create an impression (one per extra session, loosely)
          const deviceHash = faker.string.alphanumeric(32);
          await ctx.runMutation(internal.seed.mutations.insertImpression, {
            quizId,
            deviceIdHash: deviceHash,
          });
        }
      }
    }

    console.log('Seed data generation complete!');
  },
});
