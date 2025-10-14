/**
 * Read tools for quiz editor AI agent
 *
 * These tools allow the LLM to fetch quiz data on-demand and automatically
 * update the hash registry to track freshness for subsequent write operations.
 */

import type { QuizDraftPayload } from '@aery/types';
import { v } from 'convex/values';
import type { Id } from '../../_generated/dataModel';
import type { MutationCtx } from '../../_generated/server';
import { internalMutation } from '../../_generated/server';
import { computeHash } from './lib';

/**
 * Helper to create a read tool with automatic hash tracking.
 * Reduces duplication across all read tools.
 */
async function createReadToolHandler<T>(
  ctx: MutationCtx,
  args: { chatId: Id<'quizEditChats'>; quizId: Id<'quizzes'> },
  extractData: (payload: QuizDraftPayload) => T,
  hashKey: string | ((data: T, hash: string) => Record<string, unknown>)
): Promise<{ data: T; hash: string }> {
  // Fetch draft
  const draft = await ctx.db
    .query('quizDrafts')
    .withIndex('by_quiz', q => q.eq('quizId', args.quizId))
    .unique();

  if (!draft) {
    throw new Error(`No draft found for quiz ${args.quizId}`);
  }

  // Extract data - payload is typed as any in schema, cast to proper type
  const data = extractData(draft.payload as QuizDraftPayload);

  // Compute hash
  const dataJson = JSON.stringify(data);
  const hash = await computeHash(dataJson);

  // Store hash in chat registry
  const chat = await ctx.db.get(args.chatId);
  if (!chat) {
    throw new Error('Chat not found');
  }

  // Handle simple string key or complex nested key structure
  const hashUpdate = typeof hashKey === 'string' ? { [hashKey]: hash } : hashKey(data as T, hash);

  await ctx.db.patch(args.chatId, {
    contextHashes: {
      ...chat.contextHashes,
      ...hashUpdate,
    },
  });

  return { data, hash };
}

/**
 * Read all questions from the quiz draft.
 * Returns questions array and stores hash for freshness validation.
 */
export const readQuestions = internalMutation({
  args: {
    chatId: v.id('quizEditChats'),
    quizId: v.id('quizzes'),
  },
  returns: v.object({
    questions: v.any(),
    hash: v.string(),
  }),
  handler: async (ctx, args) => {
    const { data, hash } = await createReadToolHandler(
      ctx,
      args,
      payload => payload.Q || [],
      'questions'
    );
    return { questions: data, hash };
  },
});

/**
 * Read a single question by ID from the quiz draft.
 * Returns the question and stores hash in the questionById registry.
 */
export const readQuestion = internalMutation({
  args: {
    chatId: v.id('quizEditChats'),
    quizId: v.id('quizzes'),
    questionId: v.string(),
  },
  returns: v.object({
    question: v.any(),
    hash: v.string(),
  }),
  handler: async (ctx, args) => {
    // Need to get chat for existing questionById hashes
    const chat = await ctx.db.get(args.chatId);
    if (!chat) {
      throw new Error('Chat not found');
    }

    const { data, hash } = await createReadToolHandler(
      ctx,
      args,
      payload => {
        const questions = payload.Q || [];
        const question = questions.find((q: { id: string }) => q.id === args.questionId);
        if (!question) {
          throw new Error(`Question with id ${args.questionId} not found`);
        }
        return question;
      },
      (_data, computedHash) => ({
        questionById: {
          ...chat.contextHashes?.questionById,
          [args.questionId]: computedHash,
        },
      })
    );
    return { question: data, hash };
  },
});

/**
 * Read welcome screen configuration from the quiz draft.
 * Returns welcome config and stores hash.
 */
export const readWelcomeScreen = internalMutation({
  args: {
    chatId: v.id('quizEditChats'),
    quizId: v.id('quizzes'),
  },
  returns: v.object({
    welcome: v.any(),
    hash: v.string(),
  }),
  handler: async (ctx, args) => {
    const { data, hash } = await createReadToolHandler(
      ctx,
      args,
      payload => payload.C?.welcome || null,
      'welcomeScreen'
    );
    return { welcome: data, hash };
  },
});

/**
 * Read results configuration from the quiz draft.
 * Returns results config and stores hash.
 */
export const readResults = internalMutation({
  args: {
    chatId: v.id('quizEditChats'),
    quizId: v.id('quizzes'),
  },
  returns: v.object({
    results: v.any(),
    hash: v.string(),
  }),
  handler: async (ctx, args) => {
    const { data, hash } = await createReadToolHandler(
      ctx,
      args,
      payload => payload.results || null,
      'results'
    );
    return { results: data, hash };
  },
});

/**
 * Read theme configuration from the quiz draft.
 * Returns theme config and stores hash.
 */
export const readTheme = internalMutation({
  args: {
    chatId: v.id('quizEditChats'),
    quizId: v.id('quizzes'),
  },
  returns: v.object({
    theme: v.any(),
    hash: v.string(),
  }),
  handler: async (ctx, args) => {
    const { data, hash } = await createReadToolHandler(
      ctx,
      args,
      payload => payload.C?.theme || null,
      'theme'
    );
    return { theme: data, hash };
  },
});

/**
 * Read lead collection configuration from the quiz draft.
 * Returns lead config and stores hash.
 */
export const readLeadConfig = internalMutation({
  args: {
    chatId: v.id('quizEditChats'),
    quizId: v.id('quizzes'),
  },
  returns: v.object({
    leadConfig: v.any(),
    hash: v.string(),
  }),
  handler: async (ctx, args) => {
    const { data, hash } = await createReadToolHandler(
      ctx,
      args,
      payload => payload.C?.lead || null,
      'leadConfig'
    );
    return { leadConfig: data, hash };
  },
});

/**
 * Read the entire quiz draft payload.
 * Returns complete payload and stores hash.
 * This is token-expensive and should be used sparingly.
 */
export const readEntireQuiz = internalMutation({
  args: {
    chatId: v.id('quizEditChats'),
    quizId: v.id('quizzes'),
  },
  returns: v.object({
    payload: v.any(),
    hash: v.string(),
  }),
  handler: async (ctx, args) => {
    const { data, hash } = await createReadToolHandler(ctx, args, payload => payload, 'entireQuiz');
    return { payload: data, hash };
  },
});
