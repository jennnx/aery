import { describe, expect, it } from 'vitest';
import { internal } from '../../_generated/api';
import { getConvexTest } from '../../test.setup';
import { createFullQuizSetup, createUser } from '../../test_fixtures';

describe('Read Write Tools', () => {
  describe('readEntireQuiz', () => {
    it('should return entire quiz payload and store hash', async () => {
      const t = getConvexTest();
      const asUser = t.withIdentity({ subject: 'user123' });

      await createUser(asUser, { workosUserId: 'user123' });
      const { chat, quiz } = await createFullQuizSetup(asUser, {
        userId: 'user123',
        quiz: { title: 'Test Quiz', purpose: 'Test purpose' },
      });
      if (!chat || !quiz) throw new Error('Setup failed');

      const result = await asUser.run(ctx =>
        ctx.runMutation(internal.quizzes.editor.read_write_tools.readEntireQuiz, {
          chatId: chat._id,
          quizId: quiz._id,
        })
      );

      // Should return entire payload
      expect(result.payload).toBeDefined();
      expect((result.payload as { Q?: unknown[] }).Q).toBeInstanceOf(Array);

      // Verify hash was stored
      const updatedChat = await asUser.run(ctx => ctx.db.get(chat._id));
      expect(updatedChat?.contextHashes?.entireQuiz).toBe(result.hash);
    });
  });
});
