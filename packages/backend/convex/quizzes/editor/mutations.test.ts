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
      key: 'questions',
      hash: 'abc123hash',
    });

    // Verify the hash was stored
    const updatedChat = await asUser.run(async ctx => {
      return await ctx.db.get(chat._id);
    });
    expect(updatedChat?.contextHashes?.questions).toBe('abc123hash');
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
      key: 'questions',
      hash: 'questions_hash',
    });

    await asUser.mutation(internal.quizzes.editor.mutations.updateContextHash, {
      chatId: chat._id,
      key: 'welcomeScreen',
      hash: 'welcome_hash',
    });

    await asUser.mutation(internal.quizzes.editor.mutations.updateContextHash, {
      chatId: chat._id,
      key: 'results',
      hash: 'results_hash',
    });

    // Verify all hashes are stored
    const updatedChat = await asUser.run(async ctx => {
      return await ctx.db.get(chat._id);
    });
    expect(updatedChat?.contextHashes?.questions).toBe('questions_hash');
    expect(updatedChat?.contextHashes?.welcomeScreen).toBe('welcome_hash');
    expect(updatedChat?.contextHashes?.results).toBe('results_hash');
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
      key: 'questions',
      hash: 'old_hash',
    });

    // Update to new hash
    await asUser.mutation(internal.quizzes.editor.mutations.updateContextHash, {
      chatId: chat._id,
      key: 'questions',
      hash: 'new_hash',
    });

    // Verify new hash replaced old one
    const updatedChat = await asUser.run(async ctx => {
      return await ctx.db.get(chat._id);
    });
    expect(updatedChat?.contextHashes?.questions).toBe('new_hash');
  });

  it('should update per-question hash in questionById record', async () => {
    const t = getConvexTest();
    const asUser = t.withIdentity({ subject: 'user123' });

    await createUser(asUser, { workosUserId: 'user123' });
    const { chat } = await createFullQuizSetup(asUser, { userId: 'user123' });
    if (!chat) throw new Error('Failed to create chat');

    // Update a question-specific hash
    await asUser.mutation(internal.quizzes.editor.mutations.updateQuestionHash, {
      chatId: chat._id,
      questionId: 'q1',
      hash: 'q1_hash',
    });

    // Verify the hash was stored in questionById
    const updatedChat = await asUser.run(async ctx => {
      return await ctx.db.get(chat._id);
    });
    expect(updatedChat?.contextHashes?.questionById?.q1).toBe('q1_hash');
  });

  it('should update multiple question hashes independently', async () => {
    const t = getConvexTest();
    const asUser = t.withIdentity({ subject: 'user123' });

    await createUser(asUser, { workosUserId: 'user123' });
    const { chat } = await createFullQuizSetup(asUser, { userId: 'user123' });
    if (!chat) throw new Error('Failed to create chat');

    // Update multiple question hashes
    await asUser.mutation(internal.quizzes.editor.mutations.updateQuestionHash, {
      chatId: chat._id,
      questionId: 'q1',
      hash: 'q1_hash',
    });

    await asUser.mutation(internal.quizzes.editor.mutations.updateQuestionHash, {
      chatId: chat._id,
      questionId: 'q2',
      hash: 'q2_hash',
    });

    await asUser.mutation(internal.quizzes.editor.mutations.updateQuestionHash, {
      chatId: chat._id,
      questionId: 'q3',
      hash: 'q3_hash',
    });

    // Verify all question hashes are stored
    const updatedChat = await asUser.run(async ctx => {
      return await ctx.db.get(chat._id);
    });
    expect(updatedChat?.contextHashes?.questionById?.q1).toBe('q1_hash');
    expect(updatedChat?.contextHashes?.questionById?.q2).toBe('q2_hash');
    expect(updatedChat?.contextHashes?.questionById?.q3).toBe('q3_hash');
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
      key: 'questions',
      hash: 'questions_hash',
    });

    await asUser.mutation(internal.quizzes.editor.mutations.updateContextHash, {
      chatId: chat._id,
      key: 'welcomeScreen',
      hash: 'welcome_hash',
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
      key: 'questions',
      hash: 'questions_hash',
    });

    await asUser.mutation(internal.quizzes.editor.mutations.updateContextHash, {
      chatId: chat._id,
      key: 'welcomeScreen',
      hash: 'welcome_hash',
    });

    await asUser.mutation(internal.quizzes.editor.mutations.updateContextHash, {
      chatId: chat._id,
      key: 'results',
      hash: 'results_hash',
    });

    // Clear specific hashes
    await asUser.mutation(internal.quizzes.editor.mutations.clearContextHashes, {
      chatId: chat._id,
      keys: ['questions', 'results'],
    });

    // Verify only specified hashes are cleared
    const updatedChat = await asUser.run(async ctx => {
      return await ctx.db.get(chat._id);
    });
    expect(updatedChat?.contextHashes?.questions).toBeUndefined();
    expect(updatedChat?.contextHashes?.results).toBeUndefined();
    expect(updatedChat?.contextHashes?.welcomeScreen).toBe('welcome_hash');
  });

  it('should preserve questionById when clearing top-level hashes', async () => {
    const t = getConvexTest();
    const asUser = t.withIdentity({ subject: 'user123' });

    await createUser(asUser, { workosUserId: 'user123' });
    const { chat } = await createFullQuizSetup(asUser, { userId: 'user123' });
    if (!chat) throw new Error('Failed to create chat');

    // Set top-level hash and question hash
    await asUser.mutation(internal.quizzes.editor.mutations.updateContextHash, {
      chatId: chat._id,
      key: 'questions',
      hash: 'questions_hash',
    });

    await asUser.mutation(internal.quizzes.editor.mutations.updateQuestionHash, {
      chatId: chat._id,
      questionId: 'q1',
      hash: 'q1_hash',
    });

    // Clear questions hash
    await asUser.mutation(internal.quizzes.editor.mutations.clearContextHashes, {
      chatId: chat._id,
      keys: ['questions'],
    });

    // Verify questions hash cleared but questionById preserved
    const updatedChat = await asUser.run(async ctx => {
      return await ctx.db.get(chat._id);
    });
    expect(updatedChat?.contextHashes?.questions).toBeUndefined();
    expect(updatedChat?.contextHashes?.questionById?.q1).toBe('q1_hash');
  });
});
