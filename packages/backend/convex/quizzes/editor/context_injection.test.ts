import type { FunctionReturnType } from 'convex/server';
import { describe, expect, it } from 'vitest';
import { internal } from '../../_generated/api';
import { computeHash } from '../../lib/compute_hash';
import { getConvexTest } from '../../test.setup';
import { createFullQuizSetup, createUser } from '../../test_fixtures';

describe('prepareUserMessageWithUniversalContext', () => {
  it('should inject both contexts when no hashes exist', async () => {
    const t = getConvexTest();
    const asUser = t.withIdentity({ subject: 'user123' });

    await createUser(asUser, { workosUserId: 'user123' });
    const { chat, quiz, businessProfile } = await createFullQuizSetup(asUser, {
      userId: 'user123',
      businessProfile: { summary: 'Test business summary' },
      quiz: { title: 'Test Quiz', purpose: 'Test purpose' },
    });
    if (!chat || !quiz || !businessProfile) throw new Error('Setup failed');

    const result: FunctionReturnType<
      typeof internal.quizzes.editor.context_injection.prepareUserMessageWithUniversalContext
    > = await asUser.run(ctx =>
      ctx.runQuery(
        internal.quizzes.editor.context_injection.prepareUserMessageWithUniversalContext,
        {
          chatId: chat._id,
          quizId: quiz._id,
          businessProfileId: businessProfile._id,
          userMessage: 'Hello AI',
        }
      )
    );

    // Should inject both contexts
    expect(result.injectedData).toHaveLength(2);
    expect(result.injectedData.map(d => d.key)).toContain('businessSummary');
    expect(result.injectedData.map(d => d.key)).toContain('quizSummary');

    // Message should contain the original message plus injected content
    expect(result.message).toContain('Hello AI');
    expect(result.message).toContain('<<<SYSTEM_UPDATE>>>');
    expect(result.message).toContain('Test business summary');
  });

  it('should not inject when hashes match (no changes)', async () => {
    const t = getConvexTest();
    const asUser = t.withIdentity({ subject: 'user123' });

    await createUser(asUser, { workosUserId: 'user123' });
    const { chat, quiz, businessProfile } = await createFullQuizSetup(asUser, {
      userId: 'user123',
      businessProfile: { summary: 'Test business summary' },
    });
    if (!chat || !quiz || !businessProfile) throw new Error('Setup failed');

    // Pre-store matching hashes
    const businessSummary = 'Test business summary';
    const businessHash = await computeHash(businessSummary);
    await asUser.mutation(internal.quizzes.editor.mutations.updateContextHash, {
      chatId: chat._id,
      key: 'businessSummary',
      hash: businessHash,
    });

    const quizSummaryData = await asUser.run(async ctx => {
      const q = await ctx.db.get(quiz._id);
      return JSON.stringify({
        title: q?.title,
        purpose: q?.purpose,
        numQuestions: 1,
      });
    });
    const quizHash = await computeHash(quizSummaryData);
    await asUser.mutation(internal.quizzes.editor.mutations.updateContextHash, {
      chatId: chat._id,
      key: 'quizSummary',
      hash: quizHash,
    });

    const result: FunctionReturnType<
      typeof internal.quizzes.editor.context_injection.prepareUserMessageWithUniversalContext
    > = await asUser.run(ctx =>
      ctx.runQuery(
        internal.quizzes.editor.context_injection.prepareUserMessageWithUniversalContext,
        {
          chatId: chat._id,
          quizId: quiz._id,
          businessProfileId: businessProfile._id,
          userMessage: 'Hello AI',
        }
      )
    );

    // Should not inject anything
    expect(result.injectedData).toHaveLength(0);
    expect(result.message).toBe('Hello AI');
    expect(result.message).not.toContain('<<<SYSTEM_UPDATE>>>');
  });

  it('should inject only businessSummary when it changed', async () => {
    const t = getConvexTest();
    const asUser = t.withIdentity({ subject: 'user123' });

    await createUser(asUser, { workosUserId: 'user123' });
    const { chat, quiz, businessProfile } = await createFullQuizSetup(asUser, {
      userId: 'user123',
      businessProfile: { summary: 'Updated business summary' },
    });
    if (!chat || !quiz || !businessProfile) throw new Error('Setup failed');

    // Store old businessSummary hash
    const oldBusinessHash = await computeHash('Old business summary');
    await asUser.mutation(internal.quizzes.editor.mutations.updateContextHash, {
      chatId: chat._id,
      key: 'businessSummary',
      hash: oldBusinessHash,
    });

    // Store matching quizSummary hash
    const quizSummaryData = await asUser.run(async ctx => {
      const q = await ctx.db.get(quiz._id);
      return JSON.stringify({
        title: q?.title,
        purpose: q?.purpose,
        numQuestions: 1,
      });
    });
    const quizHash = await computeHash(quizSummaryData);
    await asUser.mutation(internal.quizzes.editor.mutations.updateContextHash, {
      chatId: chat._id,
      key: 'quizSummary',
      hash: quizHash,
    });

    const result: FunctionReturnType<
      typeof internal.quizzes.editor.context_injection.prepareUserMessageWithUniversalContext
    > = await asUser.run(ctx =>
      ctx.runQuery(
        internal.quizzes.editor.context_injection.prepareUserMessageWithUniversalContext,
        {
          chatId: chat._id,
          quizId: quiz._id,
          businessProfileId: businessProfile._id,
          userMessage: 'Hello AI',
        }
      )
    );

    // Should inject only businessSummary
    expect(result.injectedData).toHaveLength(1);
    expect(result.injectedData[0]?.key).toBe('businessSummary');
    expect(result.message).toContain('Updated business summary');
  });

  it('should inject only quizSummary when it changed', async () => {
    const t = getConvexTest();
    const asUser = t.withIdentity({ subject: 'user123' });

    await createUser(asUser, { workosUserId: 'user123' });
    const { chat, quiz, businessProfile } = await createFullQuizSetup(asUser, {
      userId: 'user123',
      businessProfile: { summary: 'Test business summary' },
      quiz: { title: 'Updated Quiz Title' },
    });
    if (!chat || !quiz || !businessProfile) throw new Error('Setup failed');

    // Store matching businessSummary hash
    const businessSummary = 'Test business summary';
    const businessHash = await computeHash(businessSummary);
    await asUser.mutation(internal.quizzes.editor.mutations.updateContextHash, {
      chatId: chat._id,
      key: 'businessSummary',
      hash: businessHash,
    });

    // Store old quizSummary hash
    const oldQuizHash = await computeHash(JSON.stringify({ title: 'Old Title' }));
    await asUser.mutation(internal.quizzes.editor.mutations.updateContextHash, {
      chatId: chat._id,
      key: 'quizSummary',
      hash: oldQuizHash,
    });

    const result = await asUser.run(ctx =>
      ctx.runQuery(
        internal.quizzes.editor.context_injection.prepareUserMessageWithUniversalContext,
        {
          chatId: chat._id,
          quizId: quiz._id,
          businessProfileId: businessProfile._id,
          userMessage: 'Hello AI',
        }
      )
    );

    // Should inject only quizSummary
    expect(result.injectedData).toHaveLength(1);
    expect(result.injectedData[0]?.key).toBe('quizSummary');
    expect(result.message).toContain('Updated Quiz Title');
  });

  it('should compute correct hashes in injectedData', async () => {
    const t = getConvexTest();
    const asUser = t.withIdentity({ subject: 'user123' });

    await createUser(asUser, { workosUserId: 'user123' });
    const { chat, quiz, businessProfile } = await createFullQuizSetup(asUser, {
      userId: 'user123',
      businessProfile: { summary: 'Test summary' },
    });
    if (!chat || !quiz || !businessProfile) throw new Error('Setup failed');

    const result: FunctionReturnType<
      typeof internal.quizzes.editor.context_injection.prepareUserMessageWithUniversalContext
    > = await asUser.run(ctx =>
      ctx.runQuery(
        internal.quizzes.editor.context_injection.prepareUserMessageWithUniversalContext,
        {
          chatId: chat._id,
          quizId: quiz._id,
          businessProfileId: businessProfile._id,
          userMessage: 'Hello',
        }
      )
    );

    // Verify hashes are valid SHA-256 (64 hex characters)
    for (const item of result.injectedData) {
      expect(item.hash).toMatch(/^[0-9a-f]{64}$/);
    }

    // Verify hash matches data
    const businessItem = result.injectedData.find(d => d.key === 'businessSummary');
    if (businessItem) {
      const expectedHash = await computeHash(businessItem.data);
      expect(businessItem.hash).toBe(expectedHash);
    }
  });
});
