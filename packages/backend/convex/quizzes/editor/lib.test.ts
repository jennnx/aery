import { beforeEach, describe, expect, test, vi } from 'vitest';
import type { Id } from '../../_generated/dataModel';
import type { MutationCtx } from '../../_generated/server';
import {
  computeHash,
  packageSystemPrompt,
  prependSystemMessageToUserMessage,
  SYSTEM_MESSAGE_END,
  SYSTEM_MESSAGE_START,
} from './lib';

describe('prependSystemMessageToUserMessage', () => {
  let mockCtx: {
    db: {
      get: ReturnType<typeof vi.fn>;
    };
    runQuery: ReturnType<typeof vi.fn>;
  };
  const chatId = 'chat123' as Id<'quizEditChats'>;
  const userContent = 'User message here';

  beforeEach(() => {
    mockCtx = {
      db: {
        get: vi.fn(),
      },
      runQuery: vi.fn(),
    };
  });

  const setupMocks = async (params: {
    businessSummary: string;
    quizPurpose: string;
    questions: Array<{ index: number; prompt: string }>;
    lastBusinessHash?: string | null;
    lastPurposeHash?: string | null;
    lastOutlineHash?: string | null;
  }) => {
    const {
      businessSummary,
      quizPurpose,
      questions,
      lastBusinessHash,
      lastPurposeHash,
      lastOutlineHash,
    } = params;

    const chat = {
      _id: chatId,
      quizId: 'quiz123' as Id<'quizzes'>,
      lastBusinessSummaryHash: lastBusinessHash ?? null,
      lastQuizPurposeHash: lastPurposeHash ?? null,
      lastQuestionsOutlineHash: lastOutlineHash ?? null,
    };

    const quiz = {
      _id: 'quiz123' as Id<'quizzes'>,
      businessProfileId: 'profile123' as Id<'businessProfiles'>,
    };

    // Chain mock calls using mockResolvedValueOnce
    mockCtx.db.get.mockResolvedValueOnce(chat).mockResolvedValueOnce(quiz);

    mockCtx.runQuery
      .mockResolvedValueOnce({
        purpose: quizPurpose,
        title: 'Quiz Title',
        numQuestions: questions.length,
        questions,
      })
      .mockResolvedValueOnce({ summary: businessSummary });
  };

  test('returns original string with no newHashes when no changes detected', async () => {
    const businessSummary = 'Business summary';
    const quizPurpose = 'Quiz purpose';
    const questions = [
      { index: 0, prompt: 'Question 1' },
      { index: 1, prompt: 'Question 2' },
    ];

    await setupMocks({
      businessSummary,
      quizPurpose,
      questions,
      lastBusinessHash: await computeHash(businessSummary),
      lastPurposeHash: await computeHash(quizPurpose),
      lastOutlineHash: await computeHash(
        questions.map((q, i) => `${i + 1}. ${q.prompt}`).join('\n')
      ),
    });

    const result = await prependSystemMessageToUserMessage(
      mockCtx as unknown as MutationCtx,
      chatId,
      userContent,
      { scope: 'all' }
    );

    expect(result.combinedMessage).toBe(userContent);
    expect(result.newHashes).toBeUndefined();
  });

  test('returns modified string with newHashes when business summary changes', async () => {
    const oldBusinessSummary = 'Old business summary';
    const newBusinessSummary = 'Updated business summary';
    const quizPurpose = 'Quiz purpose';
    const questions = [{ index: 0, prompt: 'Question 1' }];

    await setupMocks({
      businessSummary: newBusinessSummary,
      quizPurpose,
      questions,
      lastBusinessHash: await computeHash(oldBusinessSummary),
      lastPurposeHash: await computeHash(quizPurpose),
      lastOutlineHash: await computeHash(
        questions.map((q, i) => `${i + 1}. ${q.prompt}`).join('\n')
      ),
    });

    const result = await prependSystemMessageToUserMessage(
      mockCtx as unknown as MutationCtx,
      chatId,
      userContent,
      { scope: 'all' }
    );

    // Should contain original user content
    expect(result.combinedMessage).toContain(userContent);

    // Should contain system message delimiters
    expect(result.combinedMessage).toContain(SYSTEM_MESSAGE_START);
    expect(result.combinedMessage).toContain(SYSTEM_MESSAGE_END);

    // Should mention business summary changed
    expect(result.combinedMessage).toMatch(/business summary/i);

    // Should contain the new business summary
    expect(result.combinedMessage).toContain(newBusinessSummary);

    // Should return new hashes
    expect(result.newHashes).toBeDefined();
    expect(result.newHashes?.businessSummary).toBe(await computeHash(newBusinessSummary));
    expect(result.newHashes?.quizPurpose).toBe(await computeHash(quizPurpose));
  });

  test('returns modified string with newHashes when quiz purpose changes', async () => {
    const businessSummary = 'Business summary';
    const oldPurpose = 'Old purpose';
    const newPurpose = 'Updated quiz purpose';
    const questions = [{ index: 0, prompt: 'Question 1' }];

    await setupMocks({
      businessSummary,
      quizPurpose: newPurpose,
      questions,
      lastBusinessHash: await computeHash(businessSummary),
      lastPurposeHash: await computeHash(oldPurpose),
      lastOutlineHash: await computeHash(
        questions.map((q, i) => `${i + 1}. ${q.prompt}`).join('\n')
      ),
    });

    const result = await prependSystemMessageToUserMessage(
      mockCtx as unknown as MutationCtx,
      chatId,
      userContent,
      { scope: 'all' }
    );

    expect(result.combinedMessage).toContain(userContent);
    expect(result.combinedMessage).toContain(SYSTEM_MESSAGE_START);
    expect(result.combinedMessage).toContain(SYSTEM_MESSAGE_END);
    expect(result.combinedMessage).toMatch(/quiz purpose/i);
    expect(result.combinedMessage).toContain(newPurpose);

    // Should return new hashes
    expect(result.newHashes).toBeDefined();
    expect(result.newHashes?.quizPurpose).toBe(await computeHash(newPurpose));
  });

  test('returns modified string with newHashes when questions outline changes', async () => {
    const businessSummary = 'Business summary';
    const quizPurpose = 'Quiz purpose';
    const oldQuestions = [{ index: 0, prompt: 'Question 1' }];
    const newQuestions = [
      { index: 0, prompt: 'Question 1' },
      { index: 1, prompt: 'Question 2' },
    ];

    await setupMocks({
      businessSummary,
      quizPurpose,
      questions: newQuestions,
      lastBusinessHash: await computeHash(businessSummary),
      lastPurposeHash: await computeHash(quizPurpose),
      lastOutlineHash: await computeHash(
        oldQuestions.map((q, i) => `${i + 1}. ${q.prompt}`).join('\n')
      ),
    });

    const result = await prependSystemMessageToUserMessage(
      mockCtx as unknown as MutationCtx,
      chatId,
      userContent,
      { scope: 'all' }
    );

    expect(result.combinedMessage).toContain(userContent);
    expect(result.combinedMessage).toContain(SYSTEM_MESSAGE_START);
    expect(result.combinedMessage).toContain(SYSTEM_MESSAGE_END);
    expect(result.combinedMessage).toMatch(/questions outline/i);
    expect(result.combinedMessage).toContain('1. Question 1');
    expect(result.combinedMessage).toContain('2. Question 2');

    // Should return new hashes
    expect(result.newHashes).toBeDefined();
    const expectedOutlineHash = await computeHash(
      newQuestions.map((q, i) => `${i + 1}. ${q.prompt}`).join('\n')
    );
    expect(result.newHashes?.questionsOutline).toBe(expectedOutlineHash);
  });

  test('includes multiple changed fields in system message', async () => {
    const oldBusinessSummary = 'Old business';
    const newBusinessSummary = 'Updated business';
    const oldPurpose = 'Old purpose';
    const newPurpose = 'Updated purpose';
    const questions = [{ index: 0, prompt: 'Question 1' }];

    await setupMocks({
      businessSummary: newBusinessSummary,
      quizPurpose: newPurpose,
      questions,
      lastBusinessHash: await computeHash(oldBusinessSummary),
      lastPurposeHash: await computeHash(oldPurpose),
      lastOutlineHash: await computeHash(
        questions.map((q, i) => `${i + 1}. ${q.prompt}`).join('\n')
      ),
    });

    const result = await prependSystemMessageToUserMessage(
      mockCtx as unknown as MutationCtx,
      chatId,
      userContent,
      { scope: 'all' }
    );

    expect(result.combinedMessage).toContain(userContent);
    expect(result.combinedMessage).toContain(SYSTEM_MESSAGE_START);
    expect(result.combinedMessage).toContain(SYSTEM_MESSAGE_END);
    expect(result.combinedMessage).toMatch(/business summary/i);
    expect(result.combinedMessage).toMatch(/quiz purpose/i);
    expect(result.combinedMessage).toContain(newBusinessSummary);
    expect(result.combinedMessage).toContain(newPurpose);

    // Should return new hashes
    expect(result.newHashes).toBeDefined();
    expect(result.newHashes?.businessSummary).toBe(await computeHash(newBusinessSummary));
    expect(result.newHashes?.quizPurpose).toBe(await computeHash(newPurpose));
  });

  test('handles null hashes (first time setup)', async () => {
    const businessSummary = 'Business summary';
    const quizPurpose = 'Quiz purpose';
    const questions = [{ index: 0, prompt: 'Question 1' }];

    await setupMocks({
      businessSummary,
      quizPurpose,
      questions,
      lastBusinessHash: null,
      lastPurposeHash: null,
      lastOutlineHash: null,
    });

    const result = await prependSystemMessageToUserMessage(
      mockCtx as unknown as MutationCtx,
      chatId,
      userContent,
      { scope: 'all' }
    );

    // When all hashes are null, everything is considered changed
    expect(result.combinedMessage).toContain(userContent);
    expect(result.combinedMessage).toContain(SYSTEM_MESSAGE_START);
    expect(result.combinedMessage).toContain(SYSTEM_MESSAGE_END);
    expect(result.combinedMessage).toMatch(/business summary/i);
    expect(result.combinedMessage).toMatch(/quiz purpose/i);
    expect(result.combinedMessage).toMatch(/questions outline/i);

    // Should return new hashes
    expect(result.newHashes).toBeDefined();
    expect(result.newHashes?.businessSummary).toBe(await computeHash(businessSummary));
    expect(result.newHashes?.quizPurpose).toBe(await computeHash(quizPurpose));
    expect(result.newHashes?.questionsOutline).toBe(
      await computeHash(questions.map((q, i) => `${i + 1}. ${q.prompt}`).join('\n'))
    );
  });

  test('preserves original user content at the beginning', async () => {
    const businessSummary = 'Business summary';
    const oldPurpose = 'Old purpose';
    const newPurpose = 'Updated purpose';
    const questions = [{ index: 0, prompt: 'Question 1' }];

    await setupMocks({
      businessSummary,
      quizPurpose: newPurpose,
      questions,
      lastBusinessHash: await computeHash(businessSummary),
      lastPurposeHash: await computeHash(oldPurpose),
      lastOutlineHash: await computeHash(
        questions.map((q, i) => `${i + 1}. ${q.prompt}`).join('\n')
      ),
    });

    const result = await prependSystemMessageToUserMessage(
      mockCtx as unknown as MutationCtx,
      chatId,
      userContent,
      { scope: 'all' }
    );

    // User content should appear before the system message
    const userContentIndex = result.combinedMessage.indexOf(userContent);
    const systemStartIndex = result.combinedMessage.indexOf(SYSTEM_MESSAGE_START);

    expect(userContentIndex).toBeGreaterThanOrEqual(0);
    expect(systemStartIndex).toBeGreaterThan(userContentIndex);
  });
});

describe('packageSystemPrompt', () => {
  test('wraps content with delimiters', () => {
    const content = 'This is a system update';
    const result = packageSystemPrompt(content);

    expect(result).toBe(`${SYSTEM_MESSAGE_START}\n${content}\n${SYSTEM_MESSAGE_END}`);
  });

  test('handles multiline content', () => {
    const content = 'Line 1\nLine 2\nLine 3';
    const result = packageSystemPrompt(content);

    expect(result).toContain(SYSTEM_MESSAGE_START);
    expect(result).toContain(SYSTEM_MESSAGE_END);
    expect(result).toContain('Line 1\nLine 2\nLine 3');
  });

  test('handles empty string', () => {
    const result = packageSystemPrompt('');

    expect(result).toBe(`${SYSTEM_MESSAGE_START}\n\n${SYSTEM_MESSAGE_END}`);
  });
});

describe('computeHash', () => {
  test('returns consistent hash for same input', async () => {
    const input = 'test string';
    const hash1 = await computeHash(input);
    const hash2 = await computeHash(input);

    expect(hash1).toBe(hash2);
  });

  test('returns different hashes for different inputs', async () => {
    const hash1 = await computeHash('string 1');
    const hash2 = await computeHash('string 2');

    expect(hash1).not.toBe(hash2);
  });

  test('returns hex string', async () => {
    const hash = await computeHash('test');

    // SHA-256 produces 64 hex characters
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
  });
});
