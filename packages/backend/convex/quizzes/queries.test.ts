import { describe, expect, it } from 'vitest';
import { api } from '../_generated/api';
import { getConvexTest } from '../test.setup';
import { createBusinessProfile, createQuiz, createUser } from '../test_fixtures';

describe('quiz queries', () => {
  describe('listForActiveProfile', () => {
    it('filters out deleted quizzes', async () => {
      const t = getConvexTest();
      const asUser = t.withIdentity({ subject: 'user-alice' });

      await createUser(asUser, { workosUserId: 'user-alice' });
      const profile = await createBusinessProfile(asUser, { userId: 'user-alice' });
      if (!profile) throw new Error('Failed to create profile');

      // Set active profile
      await asUser.mutation(api.businessProfiles.mutations.setActiveBusinessProfile, {
        businessProfileId: profile._id,
      });

      // Create active quiz
      const activeQuiz = await createQuiz(asUser, {
        userId: 'user-alice',
        businessProfileId: profile._id,
        title: 'Active Quiz',
      });
      if (!activeQuiz) throw new Error('Failed to create quiz');

      // Create deleted quiz
      const deletedQuiz = await createQuiz(asUser, {
        userId: 'user-alice',
        businessProfileId: profile._id,
        title: 'Deleted Quiz',
      });
      if (!deletedQuiz) throw new Error('Failed to create quiz');

      // Mark as deleted
      await asUser.run(async ctx => {
        await ctx.db.patch(deletedQuiz._id, { isDeleted: true });
      });

      // Query quizzes
      const quizzes = await asUser.query(api.quizzes.queries.listForActiveProfile, {});

      // Should only return active quiz
      expect(quizzes).toHaveLength(1);
      expect(quizzes[0]?._id).toBe(activeQuiz._id);
      expect(quizzes[0]?.title).toBe('Active Quiz');
    });

    it('returns empty array when all quizzes are deleted', async () => {
      const t = getConvexTest();
      const asUser = t.withIdentity({ subject: 'user-alice' });

      await createUser(asUser, { workosUserId: 'user-alice' });
      const profile = await createBusinessProfile(asUser, { userId: 'user-alice' });
      if (!profile) throw new Error('Failed to create profile');

      // Set active profile
      await asUser.mutation(api.businessProfiles.mutations.setActiveBusinessProfile, {
        businessProfileId: profile._id,
      });

      // Create and delete quiz
      const quiz = await createQuiz(asUser, {
        userId: 'user-alice',
        businessProfileId: profile._id,
      });
      if (!quiz) throw new Error('Failed to create quiz');

      await asUser.run(async ctx => {
        await ctx.db.patch(quiz._id, { isDeleted: true });
      });

      // Query quizzes
      const quizzes = await asUser.query(api.quizzes.queries.listForActiveProfile, {});

      expect(quizzes).toHaveLength(0);
    });
  });

  describe('getQuizDetail', () => {
    it('returns null for deleted quiz', async () => {
      const t = getConvexTest();
      const asUser = t.withIdentity({ subject: 'user-alice' });

      await createUser(asUser, { workosUserId: 'user-alice' });
      const profile = await createBusinessProfile(asUser, { userId: 'user-alice' });
      if (!profile) throw new Error('Failed to create profile');

      const quiz = await createQuiz(asUser, {
        userId: 'user-alice',
        businessProfileId: profile._id,
      });
      if (!quiz) throw new Error('Failed to create quiz');

      // Delete the quiz
      await asUser.run(async ctx => {
        await ctx.db.patch(quiz._id, { isDeleted: true });
      });

      // Query quiz detail
      const detail = await asUser.query(api.quizzes.queries.getQuizDetail, {
        quizId: quiz._id,
      });

      expect(detail).toBeNull();
    });

    it('returns null for quiz owned by different user', async () => {
      const t = getConvexTest();
      const asUser = t.withIdentity({ subject: 'user-alice' });
      const asOtherUser = t.withIdentity({ subject: 'user-bob' });

      await createUser(asUser, { workosUserId: 'user-alice' });
      await createUser(asOtherUser, { workosUserId: 'user-bob' });

      const profile = await createBusinessProfile(asUser, { userId: 'user-alice' });
      if (!profile) throw new Error('Failed to create profile');

      const quiz = await createQuiz(asUser, {
        userId: 'user-alice',
        businessProfileId: profile._id,
      });
      if (!quiz) throw new Error('Failed to create quiz');

      // Query as different user
      const detail = await asOtherUser.query(api.quizzes.queries.getQuizDetail, {
        quizId: quiz._id,
      });

      expect(detail).toBeNull();
    });
  });
});
