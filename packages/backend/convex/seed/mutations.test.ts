/**
 * Tests for seed database mutations
 *
 * These mutations are DEV-only and used for seeding test data.
 */

import { describe, expect, it, vi } from 'vitest';
import { internal } from '../_generated/api';
import { getConvexTest } from '../test.setup';
import { createUser } from '../test_fixtures';
import { generateSeedBusinessProfileData } from './generators/profile';

// Mock env module to allow DEV checks to pass
vi.mock('../lib/env.ts', () => ({
  env: { DEV: true },
}));

describe('seed mutations', () => {
  describe('insertBusinessProfile', () => {
    it('creates business profile with correct data', async () => {
      const t = getConvexTest();
      const asUser = t.withIdentity({
        subject: 'user-alice',
        email: 'alice@example.com',
      });

      // Create user first
      await createUser(asUser, {
        workosUserId: 'user-alice',
        isOnboarded: true,
      });

      // Insert business profile
      const profileData = generateSeedBusinessProfileData('user-alice');
      const profileId = await asUser.mutation(internal.seed.mutations.insertBusinessProfile, {
        workosUserId: 'user-alice',
        name: profileData.name,
        websiteUrl: profileData.websiteUrl,
        research: profileData.research,
        summary: profileData.summary,
      });

      expect(profileId).toBeDefined();

      // Verify the profile was created correctly
      const profile = await asUser.run(async ctx => {
        return await ctx.db.get(profileId);
      });

      expect(profile).toMatchObject({
        userId: 'user-alice',
        name: profileData.name,
        websiteUrl: profileData.websiteUrl,
        research: profileData.research,
        summary: profileData.summary,
        isDeleted: false,
      });
    });

    it('creates business profile with generated data', async () => {
      const t = getConvexTest();
      const asUser = t.withIdentity({
        subject: 'user-bob',
        email: 'bob@example.com',
      });

      await createUser(asUser, {
        workosUserId: 'user-bob',
        isOnboarded: true,
      });

      const profileData = generateSeedBusinessProfileData('user-bob');
      const profileId = await asUser.mutation(internal.seed.mutations.insertBusinessProfile, {
        workosUserId: 'user-bob',
        name: profileData.name,
        websiteUrl: profileData.websiteUrl,
        research: profileData.research,
        summary: profileData.summary,
      });

      const profile = await asUser.run(async ctx => {
        return await ctx.db.get(profileId);
      });

      expect(profile).toMatchObject({
        userId: 'user-bob',
        name: profileData.name,
        websiteUrl: profileData.websiteUrl,
        research: profileData.research,
        summary: profileData.summary,
        isDeleted: false,
      });
    });

    it('throws when user does not exist', async () => {
      const t = getConvexTest();
      const asUser = t.withIdentity({
        subject: 'user-missing',
        email: 'missing@example.com',
      });

      // Don't create user - should throw

      await expect(
        asUser.mutation(internal.seed.mutations.insertBusinessProfile, {
          workosUserId: 'user-missing',
          name: generateSeedBusinessProfileData('user-missing').name,
          websiteUrl: generateSeedBusinessProfileData('user-missing').websiteUrl,
          research: generateSeedBusinessProfileData('user-missing').research,
          summary: generateSeedBusinessProfileData('user-missing').summary,
        })
      ).rejects.toThrowError('User with workosUserId user-missing not found');
    });
  });

  describe('insertQuiz', () => {
    it('creates quiz with correct data', async () => {
      const t = getConvexTest();
      const asUser = t.withIdentity({
        subject: 'user-alice',
        email: 'alice@example.com',
      });

      await createUser(asUser, { workosUserId: 'user-alice', isOnboarded: true });

      const profileData = generateSeedBusinessProfileData('user-alice');
      const profileId = await asUser.mutation(internal.seed.mutations.insertBusinessProfile, {
        workosUserId: 'user-alice',
        name: profileData.name,
        websiteUrl: profileData.websiteUrl,
        research: profileData.research,
        summary: profileData.summary,
      });

      // Insert quiz
      const quizId = await asUser.mutation(internal.seed.mutations.insertQuiz, {
        title: 'Marketing Quiz',
        purpose: 'Lead generation',
        slug: 'marketing-quiz',
        businessProfileId: profileId,
        userId: 'user-alice',
      });

      expect(quizId).toBeDefined();

      // Verify the quiz was created correctly
      const quiz = await asUser.run(async ctx => {
        return await ctx.db.get(quizId);
      });

      expect(quiz).toMatchObject({
        title: 'Marketing Quiz',
        purpose: 'Lead generation',
        slug: 'marketing-quiz',
        businessProfileId: profileId,
        userId: 'user-alice',
        activeReleaseId: null,
        creationJobId: null,
      });
    });

    it('creates multiple quizzes for same profile', async () => {
      const t = getConvexTest();
      const asUser = t.withIdentity({
        subject: 'user-bob',
        email: 'bob@example.com',
      });

      await createUser(asUser, { workosUserId: 'user-bob', isOnboarded: true });

      const profileData = generateSeedBusinessProfileData('user-bob');
      const profileId = await asUser.mutation(internal.seed.mutations.insertBusinessProfile, {
        workosUserId: 'user-bob',
        name: profileData.name,
        websiteUrl: profileData.websiteUrl,
        research: profileData.research,
        summary: profileData.summary,
      });

      const quiz1Id = await asUser.mutation(internal.seed.mutations.insertQuiz, {
        title: 'Quiz 1',
        purpose: 'Purpose 1',
        slug: 'quiz-1',
        businessProfileId: profileId,
        userId: 'user-bob',
      });

      const quiz2Id = await asUser.mutation(internal.seed.mutations.insertQuiz, {
        title: 'Quiz 2',
        purpose: 'Purpose 2',
        slug: 'quiz-2',
        businessProfileId: profileId,
        userId: 'user-bob',
      });

      expect(quiz1Id).not.toBe(quiz2Id);

      const quiz1Title = await asUser.run(async ctx => (await ctx.db.get(quiz1Id))?.title);
      const quiz2Title = await asUser.run(async ctx => (await ctx.db.get(quiz2Id))?.title);

      expect(quiz1Title).toBe('Quiz 1');
      expect(quiz2Title).toBe('Quiz 2');
    });
  });

  describe('insertDraft', () => {
    it('creates draft with correct data', async () => {
      const t = getConvexTest();
      const asUser = t.withIdentity({
        subject: 'user-alice',
        email: 'alice@example.com',
      });

      await createUser(asUser, { workosUserId: 'user-alice', isOnboarded: true });

      const profileData = generateSeedBusinessProfileData('user-alice');
      const profileId = await asUser.mutation(internal.seed.mutations.insertBusinessProfile, {
        workosUserId: 'user-alice',
        name: profileData.name,
        websiteUrl: profileData.websiteUrl,
        research: profileData.research,
        summary: profileData.summary,
      });

      const quizId = await asUser.mutation(internal.seed.mutations.insertQuiz, {
        title: 'Marketing Quiz',
        purpose: 'Lead generation',
        slug: 'marketing-quiz',
        businessProfileId: profileId,
        userId: 'user-alice',
      });

      const testPayload = {
        Q: [],
        C: {},
        results: {},
      };

      // Insert draft
      const draftId = await asUser.mutation(internal.seed.mutations.insertDraft, {
        quizId,
        payload: testPayload,
        userId: 'user-alice',
      });

      expect(draftId).toBeDefined();

      // Verify the draft was created correctly
      const draft = await asUser.run(async ctx => {
        return await ctx.db.get(draftId);
      });

      expect(draft).toMatchObject({
        quizId,
        payload: testPayload,
        updatedBy: 'user-alice',
      });
      expect(draft?.updatedAt).toBeGreaterThan(0);
    });

    it('creates draft with complex payload', async () => {
      const t = getConvexTest();
      const asUser = t.withIdentity({
        subject: 'user-bob',
        email: 'bob@example.com',
      });

      await createUser(asUser, { workosUserId: 'user-bob', isOnboarded: true });

      const profileData = generateSeedBusinessProfileData('user-bob');
      const profileId = await asUser.mutation(internal.seed.mutations.insertBusinessProfile, {
        workosUserId: 'user-bob',
        name: profileData.name,
        websiteUrl: profileData.websiteUrl,
        research: profileData.research,
        summary: profileData.summary,
      });

      const quizId = await asUser.mutation(internal.seed.mutations.insertQuiz, {
        title: 'Quiz',
        purpose: 'Purpose',
        slug: 'quiz',
        businessProfileId: profileId,
        userId: 'user-bob',
      });

      const complexPayload = {
        Q: [{ id: 'q1', type: 'single', prompt: 'Question 1' }],
        C: { theme: 'light' },
        results: { prompt: 'Result prompt' },
      };

      const draftId = await asUser.mutation(internal.seed.mutations.insertDraft, {
        quizId,
        payload: complexPayload,
        userId: 'user-bob',
      });

      const draft = await asUser.run(async ctx => await ctx.db.get(draftId));

      expect(draft?.payload).toEqual(complexPayload);
    });
  });

  describe('insertRelease', () => {
    it('creates release with correct data', async () => {
      const t = getConvexTest();
      const asUser = t.withIdentity({
        subject: 'user-alice',
        email: 'alice@example.com',
      });

      await createUser(asUser, { workosUserId: 'user-alice', isOnboarded: true });

      const profileData = generateSeedBusinessProfileData('user-alice');
      const profileId = await asUser.mutation(internal.seed.mutations.insertBusinessProfile, {
        workosUserId: 'user-alice',
        name: profileData.name,
        websiteUrl: profileData.websiteUrl,
        research: profileData.research,
        summary: profileData.summary,
      });

      const quizId = await asUser.mutation(internal.seed.mutations.insertQuiz, {
        title: 'Marketing Quiz',
        purpose: 'Lead generation',
        slug: 'marketing-quiz',
        businessProfileId: profileId,
        userId: 'user-alice',
      });

      const testPayload = {
        Q: [],
        C: {},
        results: {},
      };

      // Insert release
      const releaseId = await asUser.mutation(internal.seed.mutations.insertRelease, {
        quizId,
        version: 1,
        payload: testPayload,
        userId: 'user-alice',
      });

      expect(releaseId).toBeDefined();

      // Verify the release was created correctly
      const release = await asUser.run(async ctx => {
        return await ctx.db.get(releaseId);
      });

      expect(release).toMatchObject({
        quizId,
        version: 1,
        payload: testPayload,
        publishedBy: 'user-alice',
      });
      expect(release?.publishedAt).toBeGreaterThan(0);
    });

    it('creates multiple releases with different versions', async () => {
      const t = getConvexTest();
      const asUser = t.withIdentity({
        subject: 'user-bob',
        email: 'bob@example.com',
      });

      await createUser(asUser, { workosUserId: 'user-bob', isOnboarded: true });

      const profileData = generateSeedBusinessProfileData('user-bob');
      const profileId = await asUser.mutation(internal.seed.mutations.insertBusinessProfile, {
        workosUserId: 'user-bob',
        name: profileData.name,
        websiteUrl: profileData.websiteUrl,
        research: profileData.research,
        summary: profileData.summary,
      });

      const quizId = await asUser.mutation(internal.seed.mutations.insertQuiz, {
        title: 'Quiz',
        purpose: 'Purpose',
        slug: 'quiz',
        businessProfileId: profileId,
        userId: 'user-bob',
      });

      const payload1 = { Q: [], C: {}, results: {} };
      const payload2 = { Q: [{ id: 'q1' }], C: {}, results: {} };

      const release1Id = await asUser.mutation(internal.seed.mutations.insertRelease, {
        quizId,
        version: 1,
        payload: payload1,
        userId: 'user-bob',
      });

      const release2Id = await asUser.mutation(internal.seed.mutations.insertRelease, {
        quizId,
        version: 2,
        payload: payload2,
        userId: 'user-bob',
      });

      expect(release1Id).not.toBe(release2Id);

      const release1 = await asUser.run(async ctx => await ctx.db.get(release1Id));
      const release2 = await asUser.run(async ctx => await ctx.db.get(release2Id));

      expect(release1?.version).toBe(1);
      expect(release2?.version).toBe(2);
      expect(release1?.payload).toEqual(payload1);
      expect(release2?.payload).toEqual(payload2);
    });
  });

  describe('insertSubmission', () => {
    it('creates submission with release', async () => {
      const t = getConvexTest();
      const asUser = t.withIdentity({
        subject: 'user-alice',
        email: 'alice@example.com',
      });

      await createUser(asUser, { workosUserId: 'user-alice', isOnboarded: true });

      const profileData = generateSeedBusinessProfileData('user-alice');
      const profileId = await asUser.mutation(internal.seed.mutations.insertBusinessProfile, {
        workosUserId: 'user-alice',
        name: profileData.name,
        websiteUrl: profileData.websiteUrl,
        research: profileData.research,
        summary: profileData.summary,
      });

      const quizId = await asUser.mutation(internal.seed.mutations.insertQuiz, {
        title: 'Quiz',
        purpose: 'Purpose',
        slug: 'quiz',
        businessProfileId: profileId,
        userId: 'user-alice',
      });

      const releaseId = await asUser.mutation(internal.seed.mutations.insertRelease, {
        quizId,
        version: 1,
        payload: {},
        userId: 'user-alice',
      });

      const testAnswers = ['answer1', 'answer2'];

      // Insert submission
      const submissionId = await asUser.mutation(internal.seed.mutations.insertSubmission, {
        quizId,
        releaseId,
        draftId: null,
        source: 'hosted',
        answers: testAnswers,
        markdownResult: 'Your personalized result',
      });

      expect(submissionId).toBeDefined();

      // Verify submission
      const submission = await asUser.run(async ctx => await ctx.db.get(submissionId));

      expect(submission).toMatchObject({
        quizId,
        releaseId,
        draftId: null,
        source: 'hosted',
        answers: testAnswers,
        markdownResult: 'Your personalized result',
      });
    });

    it('creates submission with draft (preview mode)', async () => {
      const t = getConvexTest();
      const asUser = t.withIdentity({
        subject: 'user-bob',
        email: 'bob@example.com',
      });

      await createUser(asUser, { workosUserId: 'user-bob', isOnboarded: true });

      const profileData = generateSeedBusinessProfileData('user-bob');
      const profileId = await asUser.mutation(internal.seed.mutations.insertBusinessProfile, {
        workosUserId: 'user-bob',
        name: profileData.name,
        websiteUrl: profileData.websiteUrl,
        research: profileData.research,
        summary: profileData.summary,
      });

      const quizId = await asUser.mutation(internal.seed.mutations.insertQuiz, {
        title: 'Quiz',
        purpose: 'Purpose',
        slug: 'quiz',
        businessProfileId: profileId,
        userId: 'user-bob',
      });

      const draftId = await asUser.mutation(internal.seed.mutations.insertDraft, {
        quizId,
        payload: {},
        userId: 'user-bob',
      });

      const submissionId = await asUser.mutation(internal.seed.mutations.insertSubmission, {
        quizId,
        releaseId: null,
        draftId,
        source: 'preview',
        answers: [],
        markdownResult: 'Preview result',
      });

      const submission = await asUser.run(async ctx => await ctx.db.get(submissionId));

      expect(submission).toMatchObject({
        quizId,
        releaseId: null,
        draftId,
        source: 'preview',
        markdownResult: 'Preview result',
      });
    });
  });

  describe('insertSession', () => {
    it('creates a minimal session with required fields', async () => {
      const t = getConvexTest();
      const asUser = t.withIdentity({ subject: 'user-sessions', email: 's@example.com' });

      await createUser(asUser, { workosUserId: 'user-sessions', isOnboarded: true });

      const profileData = generateSeedBusinessProfileData('user-sessions');
      const profileId = await asUser.mutation(internal.seed.mutations.insertBusinessProfile, {
        workosUserId: 'user-sessions',
        name: profileData.name,
        websiteUrl: profileData.websiteUrl,
        research: profileData.research,
        summary: profileData.summary,
      });

      const quizId = await asUser.mutation(internal.seed.mutations.insertQuiz, {
        title: 'Quiz',
        purpose: 'Purpose',
        slug: 'quiz-sessions',
        businessProfileId: profileId,
        userId: 'user-sessions',
      });

      const releaseId = await asUser.mutation(internal.seed.mutations.insertRelease, {
        quizId,
        version: 1,
        payload: {},
        userId: 'user-sessions',
      });

      const sessionId = await asUser.mutation(internal.seed.mutations.insertSession, {
        quizId,
        releaseId,
        source: 'hosted',
      });

      expect(sessionId).toBeDefined();
      const session = await asUser.run(async ctx => await ctx.db.get(sessionId));
      expect(session).toMatchObject({ quizId, releaseId, source: 'hosted' });
    });

    it('creates a full session with optional fields', async () => {
      const t = getConvexTest();
      const asUser = t.withIdentity({ subject: 'user-sessions2', email: 's2@example.com' });

      await createUser(asUser, { workosUserId: 'user-sessions2', isOnboarded: true });

      const profileData = generateSeedBusinessProfileData('user-sessions2');
      const profileId = await asUser.mutation(internal.seed.mutations.insertBusinessProfile, {
        workosUserId: 'user-sessions2',
        name: profileData.name,
        websiteUrl: profileData.websiteUrl,
        research: profileData.research,
        summary: profileData.summary,
      });

      const quizId = await asUser.mutation(internal.seed.mutations.insertQuiz, {
        title: 'Quiz',
        purpose: 'Purpose',
        slug: 'quiz-sessions2',
        businessProfileId: profileId,
        userId: 'user-sessions2',
      });

      const releaseId = await asUser.mutation(internal.seed.mutations.insertRelease, {
        quizId,
        version: 1,
        payload: {},
        userId: 'user-sessions2',
      });

      const now = Date.now();
      const sessionId = await asUser.mutation(internal.seed.mutations.insertSession, {
        quizId,
        releaseId,
        source: 'embed',
        startedAt: now - 10000,
        completedAt: now,
        resultGenerationMs: 1500,
        utm: { source: 'newsletter', medium: 'email' },
        referrer: 'https://example.com',
        embedHost: 'example.com',
        userAgent: 'Mozilla/5.0',
      });

      const session = await asUser.run(async ctx => await ctx.db.get(sessionId));
      expect(session?.source).toBe('embed');
      expect(session?.startedAt).toBeDefined();
      expect(session?.completedAt).toBeDefined();
      expect(session?.resultGenerationMs).toBe(1500);
      expect(session?.utm?.source).toBe('newsletter');
    });
  });

  describe('insertLead', () => {
    it('creates lead with correct data', async () => {
      const t = getConvexTest();
      const asUser = t.withIdentity({
        subject: 'user-alice',
        email: 'alice@example.com',
      });

      await createUser(asUser, { workosUserId: 'user-alice', isOnboarded: true });

      const profileData = generateSeedBusinessProfileData('user-alice');
      const profileId = await asUser.mutation(internal.seed.mutations.insertBusinessProfile, {
        workosUserId: 'user-alice',
        name: profileData.name,
        websiteUrl: profileData.websiteUrl,
        research: profileData.research,
        summary: profileData.summary,
      });

      const quizId = await asUser.mutation(internal.seed.mutations.insertQuiz, {
        title: 'Quiz',
        purpose: 'Purpose',
        slug: 'quiz',
        businessProfileId: profileId,
        userId: 'user-alice',
      });

      const releaseId = await asUser.mutation(internal.seed.mutations.insertRelease, {
        quizId,
        version: 1,
        payload: {},
        userId: 'user-alice',
      });

      const submissionId = await asUser.mutation(internal.seed.mutations.insertSubmission, {
        quizId,
        releaseId,
        draftId: null,
        source: 'hosted',
        answers: [],
        markdownResult: 'Result',
      });

      const testPii = {
        email: 'lead@example.com',
        name: 'John Doe',
        companyName: 'Example Inc',
      };

      // Insert lead
      const leadId = await asUser.mutation(internal.seed.mutations.insertLead, {
        quizId,
        businessProfileId: profileId,
        releaseId,
        submissionId,
        pii: testPii,
        leadScore: 85,
        notes: 'Hot lead',
      });

      expect(leadId).toBeDefined();

      // Verify lead
      const lead = await asUser.run(async ctx => await ctx.db.get(leadId));

      expect(lead).toMatchObject({
        quizId,
        businessProfileId: profileId,
        releaseId,
        submissionId,
        pii: testPii,
        leadScore: 85,
        notes: 'Hot lead',
      });
      // Note: profileData is not directly verifiable here as lead doesn't store profile details
    });

    it('creates lead with string leadScore', async () => {
      const t = getConvexTest();
      const asUser = t.withIdentity({
        subject: 'user-bob',
        email: 'bob@example.com',
      });

      await createUser(asUser, { workosUserId: 'user-bob', isOnboarded: true });

      const profileData = generateSeedBusinessProfileData('user-bob');
      const profileId = await asUser.mutation(internal.seed.mutations.insertBusinessProfile, {
        workosUserId: 'user-bob',
        name: profileData.name,
        websiteUrl: profileData.websiteUrl,
        research: profileData.research,
        summary: profileData.summary,
      });

      const quizId = await asUser.mutation(internal.seed.mutations.insertQuiz, {
        title: 'Quiz',
        purpose: 'Purpose',
        slug: 'quiz',
        businessProfileId: profileId,
        userId: 'user-bob',
      });

      const releaseId = await asUser.mutation(internal.seed.mutations.insertRelease, {
        quizId,
        version: 1,
        payload: {},
        userId: 'user-bob',
      });

      const submissionId = await asUser.mutation(internal.seed.mutations.insertSubmission, {
        quizId,
        releaseId,
        draftId: null,
        source: 'hosted',
        answers: [],
        markdownResult: 'Result',
      });

      const leadId = await asUser.mutation(internal.seed.mutations.insertLead, {
        quizId,
        businessProfileId: profileId,
        releaseId,
        submissionId,
        pii: { email: 'test@test.com' },
        leadScore: 'qualified',
      });

      const lead = await asUser.run(async ctx => await ctx.db.get(leadId));

      expect(lead?.leadScore).toBe('qualified');
      // Note: profileData is not directly verifiable here as lead doesn't store profile details
    });
  });
});
