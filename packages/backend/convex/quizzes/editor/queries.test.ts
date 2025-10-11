/**
 * Tests for quiz editor queries
 */

import { describe, expect, it } from 'vitest';
import { api } from '../../_generated/api';
import { getConvexTest } from '../../test.setup';
import { createFullQuizSetup, createUser } from '../../test_fixtures';

describe('quiz editor queries', () => {
  describe('getMessagesForChat', () => {
    it('returns messages for a valid chat', async () => {
      // Arrange: Create test instance
      const t = getConvexTest();
      const asUser = t.withIdentity({ subject: 'user123' });

      // Create user in DB (required for auth)
      await createUser(asUser, { workosUserId: 'user123' });

      // Create full quiz setup
      const { chat } = await createFullQuizSetup(asUser, { userId: 'user123' });
      if (!chat) throw new Error('Failed to create chat');

      // Act: Get messages for the chat
      const messages = await asUser.query(api.quizzes.editor.queries.getMessagesForChat, {
        chatId: chat._id,
      });

      // Assert: Should return messages array (may be empty initially)
      expect(Array.isArray(messages)).toBe(true);
    });

    it('returns empty array when chat does not exist', async () => {
      const t = getConvexTest();
      const asUser = t.withIdentity({ subject: 'user123' });

      // Create user in DB (required for auth)
      await createUser(asUser, { workosUserId: 'user123' });

      // Create a real chat then get its ID, then delete it to make it "not exist"
      const { chat } = await createFullQuizSetup(asUser, { userId: 'user123' });
      if (!chat) throw new Error('Failed to create chat');
      const chatId = chat._id;
      await asUser.run(async ctx => {
        await ctx.db.delete(chatId);
      });

      // Act: Try to call with deleted (non-existent) chat
      const messages = await asUser.query(api.quizzes.editor.queries.getMessagesForChat, {
        chatId,
      });

      // Assert: Should return empty array instead of throwing
      expect(Array.isArray(messages)).toBe(true);
      expect(messages.length).toBe(0);
    });
  });
});
