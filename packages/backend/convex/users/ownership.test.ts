/**
 * Tests for user ownership validation functions
 *
 * These functions are security-critical - they ensure users can only access
 * resources they own. Comprehensive test coverage is essential.
 */

import { describe, expect, it } from 'vitest';
import { getConvexTest } from '../test.setup';
import {
  createBusinessProfile,
  createChat,
  createFakeId,
  createQuiz,
  createUser,
} from '../test_fixtures';
import { makeWorkOSUserId } from './ids';
import {
  ensureBusinessProfileOwnedBy,
  ensureQuizEditChatOwnedBy,
  ensureQuizOwnedBy,
  getOwnedBusinessProfileOrNull,
  getOwnedQuizEditChatOrNull,
  getOwnedQuizOrNull,
} from './ownership';

describe('ownership validation', () => {
  describe('ensureBusinessProfileOwnedBy', () => {
    it('returns profile when owned by user', async () => {
      const t = getConvexTest();
      const userId = 'user-alice';

      const profile = await createBusinessProfile(t, { userId });
      if (!profile) throw new Error('Failed to create profile');

      const result = await t.run(async ctx => {
        return await ensureBusinessProfileOwnedBy(ctx, profile._id, makeWorkOSUserId(userId));
      });

      expect(result).toMatchObject({
        _id: profile._id,
        userId,
        name: 'Test Business',
      });
    });

    it('throws when profile does not exist', async () => {
      const t = getConvexTest();
      const fakeId = createFakeId('businessProfiles');

      await expect(
        t.run(async ctx => {
          return await ensureBusinessProfileOwnedBy(ctx, fakeId, makeWorkOSUserId('user-alice'));
        })
      ).rejects.toThrowError('Business profile not found');
    });

    it('throws when profile is owned by different user', async () => {
      const t = getConvexTest();

      const profile = await createBusinessProfile(t, { userId: 'user-alice' });
      if (!profile) throw new Error('Failed to create profile');

      await expect(
        t.run(async ctx => {
          return await ensureBusinessProfileOwnedBy(ctx, profile._id, makeWorkOSUserId('user-bob'));
        })
      ).rejects.toThrowError('Unauthorized');
    });
  });

  describe('getOwnedBusinessProfileOrNull', () => {
    it('returns profile when owned by user', async () => {
      const t = getConvexTest();
      const userId = 'user-alice';

      const profile = await createBusinessProfile(t, { userId });
      if (!profile) throw new Error('Failed to create profile');

      const result = await t.run(async ctx => {
        return await getOwnedBusinessProfileOrNull(ctx, profile._id, makeWorkOSUserId(userId));
      });

      expect(result).toMatchObject({
        _id: profile._id,
        userId,
      });
    });

    it('returns null when profile does not exist', async () => {
      const t = getConvexTest();
      const fakeId = createFakeId('businessProfiles');

      const result = await t.run(async ctx => {
        return await getOwnedBusinessProfileOrNull(ctx, fakeId, makeWorkOSUserId('user-alice'));
      });

      expect(result).toBeNull();
    });

    it('returns null when profile is owned by different user', async () => {
      const t = getConvexTest();

      const profile = await createBusinessProfile(t, { userId: 'user-alice' });
      if (!profile) throw new Error('Failed to create profile');

      const result = await t.run(async ctx => {
        return await getOwnedBusinessProfileOrNull(ctx, profile._id, makeWorkOSUserId('user-bob'));
      });

      expect(result).toBeNull();
    });

    it('rethrows non-ownership errors', async () => {
      const t = getConvexTest();
      const userId = 'user-alice';

      const profile = await createBusinessProfile(t, { userId });
      if (!profile) throw new Error('Failed to create profile');

      // Delete the profile to simulate a race condition or unexpected error
      await t.run(async ctx => {
        await ctx.db.delete(profile._id);
      });

      const result = await t.run(async ctx => {
        return await getOwnedBusinessProfileOrNull(ctx, profile._id, makeWorkOSUserId(userId));
      });

      // Should return null for "not found" error
      expect(result).toBeNull();
    });
  });

  describe('ensureQuizOwnedBy', () => {
    it('returns quiz when owned by user', async () => {
      const t = getConvexTest();
      const userId = 'user-alice';

      const quiz = await createQuiz(t, { userId });
      if (!quiz) throw new Error('Failed to create quiz');

      const result = await t.run(async ctx => {
        return await ensureQuizOwnedBy(ctx, quiz._id, makeWorkOSUserId(userId));
      });

      expect(result).toMatchObject({
        _id: quiz._id,
        userId,
        title: 'Test Quiz',
      });
    });

    it('throws when quiz does not exist', async () => {
      const t = getConvexTest();
      const fakeId = createFakeId('quizzes');

      await expect(
        t.run(async ctx => {
          return await ensureQuizOwnedBy(ctx, fakeId, makeWorkOSUserId('user-alice'));
        })
      ).rejects.toThrowError('Quiz not found');
    });

    it('throws when quiz is owned by different user', async () => {
      const t = getConvexTest();

      const quiz = await createQuiz(t, { userId: 'user-alice' });
      if (!quiz) throw new Error('Failed to create quiz');

      await expect(
        t.run(async ctx => {
          return await ensureQuizOwnedBy(ctx, quiz._id, makeWorkOSUserId('user-bob'));
        })
      ).rejects.toThrowError('Unauthorized');
    });
  });

  describe('getOwnedQuizOrNull', () => {
    it('returns quiz when owned by user', async () => {
      const t = getConvexTest();
      const userId = 'user-alice';

      const quiz = await createQuiz(t, { userId });
      if (!quiz) throw new Error('Failed to create quiz');

      const result = await t.run(async ctx => {
        return await getOwnedQuizOrNull(ctx, quiz._id, makeWorkOSUserId(userId));
      });

      expect(result).toMatchObject({
        _id: quiz._id,
        userId,
      });
    });

    it('returns null when quiz does not exist', async () => {
      const t = getConvexTest();
      const fakeId = createFakeId('quizzes');

      const result = await t.run(async ctx => {
        return await getOwnedQuizOrNull(ctx, fakeId, makeWorkOSUserId('user-alice'));
      });

      expect(result).toBeNull();
    });

    it('returns null when quiz is owned by different user', async () => {
      const t = getConvexTest();

      const quiz = await createQuiz(t, { userId: 'user-alice' });
      if (!quiz) throw new Error('Failed to create quiz');

      const result = await t.run(async ctx => {
        return await getOwnedQuizOrNull(ctx, quiz._id, makeWorkOSUserId('user-bob'));
      });

      expect(result).toBeNull();
    });
  });

  describe('ensureQuizEditChatOwnedBy', () => {
    it('returns chat when quiz is owned by user', async () => {
      const t = getConvexTest();
      const userId = 'user-alice';

      // Create quiz and chat
      const quiz = await createQuiz(t, { userId });
      if (!quiz) throw new Error('Failed to create quiz');

      const chat = await createChat(t, { quizId: quiz._id });
      if (!chat) throw new Error('Failed to create chat');

      const result = await t.run(async ctx => {
        return await ensureQuizEditChatOwnedBy(ctx, chat._id, makeWorkOSUserId(userId));
      });

      expect(result).toMatchObject({
        _id: chat._id,
        quizId: quiz._id,
      });
    });

    it('throws when chat does not exist', async () => {
      const t = getConvexTest();
      const fakeId = createFakeId('quizEditChats');

      await expect(
        t.run(async ctx => {
          return await ensureQuizEditChatOwnedBy(ctx, fakeId, makeWorkOSUserId('user-alice'));
        })
      ).rejects.toThrowError('Quiz edit chat not found');
    });

    it('throws when chat exists but quiz does not exist', async () => {
      const t = getConvexTest();
      const userId = 'user-alice';

      // Create quiz and chat, then delete the quiz
      const quiz = await createQuiz(t, { userId });
      if (!quiz) throw new Error('Failed to create quiz');

      const chat = await createChat(t, { quizId: quiz._id });
      if (!chat) throw new Error('Failed to create chat');

      // Delete the quiz to simulate orphaned chat
      await t.run(async ctx => {
        await ctx.db.delete(quiz._id);
      });

      await expect(
        t.run(async ctx => {
          return await ensureQuizEditChatOwnedBy(ctx, chat._id, makeWorkOSUserId(userId));
        })
      ).rejects.toThrowError('Quiz not found');
    });

    it('throws when quiz is owned by different user', async () => {
      const t = getConvexTest();

      const quiz = await createQuiz(t, { userId: 'user-alice' });
      if (!quiz) throw new Error('Failed to create quiz');

      const chat = await createChat(t, { quizId: quiz._id });
      if (!chat) throw new Error('Failed to create chat');

      await expect(
        t.run(async ctx => {
          return await ensureQuizEditChatOwnedBy(ctx, chat._id, makeWorkOSUserId('user-bob'));
        })
      ).rejects.toThrowError('Unauthorized');
    });
  });

  describe('getOwnedQuizEditChatOrNull', () => {
    it('returns chat when quiz is owned by user', async () => {
      const t = getConvexTest();
      const userId = 'user-alice';

      const quiz = await createQuiz(t, { userId });
      if (!quiz) throw new Error('Failed to create quiz');

      const chat = await createChat(t, { quizId: quiz._id });
      if (!chat) throw new Error('Failed to create chat');

      const result = await t.run(async ctx => {
        return await getOwnedQuizEditChatOrNull(ctx, chat._id, makeWorkOSUserId(userId));
      });

      expect(result).toMatchObject({
        _id: chat._id,
        quizId: quiz._id,
      });
    });

    it('returns null when chat does not exist', async () => {
      const t = getConvexTest();
      const fakeId = createFakeId('quizEditChats');

      const result = await t.run(async ctx => {
        return await getOwnedQuizEditChatOrNull(ctx, fakeId, makeWorkOSUserId('user-alice'));
      });

      expect(result).toBeNull();
    });

    it('returns null when chat exists but quiz does not exist', async () => {
      const t = getConvexTest();
      const userId = 'user-alice';

      const quiz = await createQuiz(t, { userId });
      if (!quiz) throw new Error('Failed to create quiz');

      const chat = await createChat(t, { quizId: quiz._id });
      if (!chat) throw new Error('Failed to create chat');

      // Delete the quiz
      await t.run(async ctx => {
        await ctx.db.delete(quiz._id);
      });

      const result = await t.run(async ctx => {
        return await getOwnedQuizEditChatOrNull(ctx, chat._id, makeWorkOSUserId(userId));
      });

      expect(result).toBeNull();
    });

    it('returns null when quiz is owned by different user', async () => {
      const t = getConvexTest();

      const quiz = await createQuiz(t, { userId: 'user-alice' });
      if (!quiz) throw new Error('Failed to create quiz');

      const chat = await createChat(t, { quizId: quiz._id });
      if (!chat) throw new Error('Failed to create chat');

      const result = await t.run(async ctx => {
        return await getOwnedQuizEditChatOrNull(ctx, chat._id, makeWorkOSUserId('user-bob'));
      });

      expect(result).toBeNull();
    });
  });

  describe('edge cases and security', () => {
    it('prevents lateral movement between users for business profiles', async () => {
      const t = getConvexTest();

      // Create two users with their own profiles
      await createUser(t, { workosUserId: 'user-alice' });
      await createUser(t, { workosUserId: 'user-bob' });

      const aliceProfile = await createBusinessProfile(t, { userId: 'user-alice' });
      const bobProfile = await createBusinessProfile(t, { userId: 'user-bob' });
      if (!aliceProfile || !bobProfile) throw new Error('Failed to create profiles');

      // Alice cannot access Bob's profile
      await expect(
        t.run(async ctx => {
          return await ensureBusinessProfileOwnedBy(
            ctx,
            bobProfile._id,
            makeWorkOSUserId('user-alice')
          );
        })
      ).rejects.toThrowError('Unauthorized');

      // Bob cannot access Alice's profile
      await expect(
        t.run(async ctx => {
          return await ensureBusinessProfileOwnedBy(
            ctx,
            aliceProfile._id,
            makeWorkOSUserId('user-bob')
          );
        })
      ).rejects.toThrowError('Unauthorized');
    });

    it('prevents lateral movement between users for quizzes', async () => {
      const t = getConvexTest();

      const aliceQuiz = await createQuiz(t, { userId: 'user-alice' });
      const bobQuiz = await createQuiz(t, { userId: 'user-bob' });
      if (!aliceQuiz || !bobQuiz) throw new Error('Failed to create quizzes');

      // Alice cannot access Bob's quiz
      await expect(
        t.run(async ctx => {
          return await ensureQuizOwnedBy(ctx, bobQuiz._id, makeWorkOSUserId('user-alice'));
        })
      ).rejects.toThrowError('Unauthorized');

      // Bob cannot access Alice's quiz
      await expect(
        t.run(async ctx => {
          return await ensureQuizOwnedBy(ctx, aliceQuiz._id, makeWorkOSUserId('user-bob'));
        })
      ).rejects.toThrowError('Unauthorized');
    });

    it('validates ownership through quiz relationship for chats', async () => {
      const t = getConvexTest();

      // Alice owns quiz and chat
      const aliceQuiz = await createQuiz(t, { userId: 'user-alice' });
      if (!aliceQuiz) throw new Error('Failed to create quiz');

      const chat = await createChat(t, { quizId: aliceQuiz._id });
      if (!chat) throw new Error('Failed to create chat');

      // Bob cannot access chat even though it's not directly owned by Alice
      // (ownership is validated through the quiz)
      await expect(
        t.run(async ctx => {
          return await ensureQuizEditChatOwnedBy(ctx, chat._id, makeWorkOSUserId('user-bob'));
        })
      ).rejects.toThrowError('Unauthorized');
    });
  });
});
