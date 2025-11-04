import { describe, expect, it } from 'vitest';
import { api } from '../_generated/api';
import { getConvexTest } from '../test.setup';
import {
  createBusinessProfile,
  createFakeId,
  createQuiz,
  createRelease,
  createUser,
} from '../test_fixtures';

describe('quiz deletion', () => {
  describe('deleteQuiz mutation', () => {
    it('successfully deletes a quiz owned by the user', async () => {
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
      const result = await asUser.mutation(api.quizzes.mutations.deleteQuiz, {
        quizId: quiz._id,
      });

      expect(result).toEqual({ ok: true });

      // Verify quiz is marked as deleted
      const deletedQuiz = await asUser.run(async ctx => {
        return await ctx.db.get(quiz._id);
      });

      expect(deletedQuiz?.isDeleted).toBe(true);
      expect(deletedQuiz?.activeReleaseId).toBeNull();
    });

    it('deactivates active release when deleting quiz', async () => {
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

      // Create and activate a release
      const release = await createRelease(asUser, { quizId: quiz._id });
      if (!release) throw new Error('Failed to create release');

      await asUser.run(async ctx => {
        await ctx.db.patch(quiz._id, { activeReleaseId: release._id });
      });

      // Delete the quiz
      const result = await asUser.mutation(api.quizzes.mutations.deleteQuiz, {
        quizId: quiz._id,
      });

      expect(result).toEqual({ ok: true });

      // Verify release is deactivated
      const deletedQuiz = await asUser.run(async ctx => {
        return await ctx.db.get(quiz._id);
      });

      expect(deletedQuiz?.isDeleted).toBe(true);
      expect(deletedQuiz?.activeReleaseId).toBeNull();
    });

    it('returns error when quiz is already deleted', async () => {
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

      // Mark quiz as deleted manually
      await asUser.run(async ctx => {
        await ctx.db.patch(quiz._id, { isDeleted: true });
      });

      // Try to delete again
      const result = await asUser.mutation(api.quizzes.mutations.deleteQuiz, {
        quizId: quiz._id,
      });

      expect(result).toEqual({
        ok: false,
        code: 'ALREADY_DELETED',
        message: 'Quiz is already deleted',
      });
    });

    it('throws error when quiz is owned by different user', async () => {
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

      // Try to delete as different user
      await expect(
        asOtherUser.mutation(api.quizzes.mutations.deleteQuiz, {
          quizId: quiz._id,
        })
      ).rejects.toThrow();
    });

    it('throws error when quiz does not exist', async () => {
      const t = getConvexTest();
      const asUser = t.withIdentity({ subject: 'user-alice' });

      await createUser(asUser, { workosUserId: 'user-alice' });

      // Create a fake quiz ID
      const fakeQuizId = createFakeId('quizzes');

      // Try to delete non-existent quiz
      await expect(
        asUser.mutation(api.quizzes.mutations.deleteQuiz, {
          quizId: fakeQuizId,
        })
      ).rejects.toThrow();
    });
  });
});
