import { describe, expect, it } from 'vitest';
import { internal } from '../../_generated/api';
import { getConvexTest } from '../../test.setup';
import { createFullQuizSetup, createUser } from '../../test_fixtures';

describe('Hash registry mutations', () => {
  it('should update a context hash for a chat', async () => {
    const t = getConvexTest();
    const asUser = t.withIdentity({ subject: 'user123' });

    await createUser(asUser, { workosUserId: 'user123' });
    const { chat } = await createFullQuizSetup(asUser, { userId: 'user123' });
    if (!chat) throw new Error('Failed to create chat');

    // Update a hash
    await asUser.mutation(internal.quizzes.editor.mutations.updateContextHash, {
      chatId: chat._id,
      key: 'businessSummary',
      hash: 'abc123hash',
    });

    // Verify the hash was stored
    const updatedChat = await asUser.run(async ctx => {
      return await ctx.db.get(chat._id);
    });
    expect(updatedChat?.contextHashes?.businessSummary).toBe('abc123hash');
  });

  it('should update multiple different context hashes independently', async () => {
    const t = getConvexTest();
    const asUser = t.withIdentity({ subject: 'user123' });

    await createUser(asUser, { workosUserId: 'user123' });
    const { chat } = await createFullQuizSetup(asUser, { userId: 'user123' });
    if (!chat) throw new Error('Failed to create chat');

    // Update multiple hashes
    await asUser.mutation(internal.quizzes.editor.mutations.updateContextHash, {
      chatId: chat._id,
      key: 'businessSummary',
      hash: 'business_hash',
    });

    await asUser.mutation(internal.quizzes.editor.mutations.updateContextHash, {
      chatId: chat._id,
      key: 'quizSummary',
      hash: 'quiz_hash',
    });

    await asUser.mutation(internal.quizzes.editor.mutations.updateContextHash, {
      chatId: chat._id,
      key: 'entireQuiz',
      hash: 'entire_hash',
    });

    // Verify all hashes are stored
    const updatedChat = await asUser.run(async ctx => {
      return await ctx.db.get(chat._id);
    });
    expect(updatedChat?.contextHashes?.businessSummary).toBe('business_hash');
    expect(updatedChat?.contextHashes?.quizSummary).toBe('quiz_hash');
    expect(updatedChat?.contextHashes?.entireQuiz).toBe('entire_hash');
  });

  it('should overwrite existing hash when updating same key', async () => {
    const t = getConvexTest();
    const asUser = t.withIdentity({ subject: 'user123' });

    await createUser(asUser, { workosUserId: 'user123' });
    const { chat } = await createFullQuizSetup(asUser, { userId: 'user123' });
    if (!chat) throw new Error('Failed to create chat');

    // Set initial hash
    await asUser.mutation(internal.quizzes.editor.mutations.updateContextHash, {
      chatId: chat._id,
      key: 'businessSummary',
      hash: 'old_hash',
    });

    // Update to new hash
    await asUser.mutation(internal.quizzes.editor.mutations.updateContextHash, {
      chatId: chat._id,
      key: 'businessSummary',
      hash: 'new_hash',
    });

    // Verify new hash replaced old one
    const updatedChat = await asUser.run(async ctx => {
      return await ctx.db.get(chat._id);
    });
    expect(updatedChat?.contextHashes?.businessSummary).toBe('new_hash');
  });

  it('should clear all context hashes when no keys specified', async () => {
    const t = getConvexTest();
    const asUser = t.withIdentity({ subject: 'user123' });

    await createUser(asUser, { workosUserId: 'user123' });
    const { chat } = await createFullQuizSetup(asUser, { userId: 'user123' });
    if (!chat) throw new Error('Failed to create chat');

    // Set multiple hashes
    await asUser.mutation(internal.quizzes.editor.mutations.updateContextHash, {
      chatId: chat._id,
      key: 'businessSummary',
      hash: 'business_hash',
    });

    await asUser.mutation(internal.quizzes.editor.mutations.updateContextHash, {
      chatId: chat._id,
      key: 'quizSummary',
      hash: 'quiz_hash',
    });

    // Clear all hashes
    await asUser.mutation(internal.quizzes.editor.mutations.clearContextHashes, {
      chatId: chat._id,
    });

    // Verify all hashes are cleared
    const updatedChat = await asUser.run(async ctx => {
      return await ctx.db.get(chat._id);
    });
    expect(updatedChat?.contextHashes).toBeUndefined();
  });

  it('should clear specific context hashes when keys provided', async () => {
    const t = getConvexTest();
    const asUser = t.withIdentity({ subject: 'user123' });

    await createUser(asUser, { workosUserId: 'user123' });
    const { chat } = await createFullQuizSetup(asUser, { userId: 'user123' });
    if (!chat) throw new Error('Failed to create chat');

    // Set multiple hashes
    await asUser.mutation(internal.quizzes.editor.mutations.updateContextHash, {
      chatId: chat._id,
      key: 'businessSummary',
      hash: 'business_hash',
    });

    await asUser.mutation(internal.quizzes.editor.mutations.updateContextHash, {
      chatId: chat._id,
      key: 'quizSummary',
      hash: 'quiz_hash',
    });

    await asUser.mutation(internal.quizzes.editor.mutations.updateContextHash, {
      chatId: chat._id,
      key: 'entireQuiz',
      hash: 'entire_hash',
    });

    // Clear specific hashes
    await asUser.mutation(internal.quizzes.editor.mutations.clearContextHashes, {
      chatId: chat._id,
      keys: ['businessSummary', 'entireQuiz'],
    });

    // Verify only specified hashes are cleared
    const updatedChat = await asUser.run(async ctx => {
      return await ctx.db.get(chat._id);
    });
    expect(updatedChat?.contextHashes?.businessSummary).toBeUndefined();
    expect(updatedChat?.contextHashes?.entireQuiz).toBeUndefined();
    expect(updatedChat?.contextHashes?.quizSummary).toBe('quiz_hash');
  });
});
