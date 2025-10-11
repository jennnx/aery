import { v } from 'convex/values';
import { internal } from '../../_generated/api';
import { internalMutation, mutation } from '../../_generated/server';
import { ensureQuizOwnedBy } from '../../users/ownership';
import { requireAuth } from '../../users/utils';
import { buildQuizEditorContext, createSystemMessage } from './lib';
import { quizEditorSystemPrompt } from './prompts';

// Dummy mutation for creating and starting a thread
export const createChat = mutation({
  args: {
    prompt: v.string(),
    quizId: v.id('quizzes'),
    businessProfileId: v.id('businessProfiles'),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    await ensureQuizOwnedBy(ctx, args.quizId, user.workosUserId);

    const chatId = await ctx.db.insert('quizEditChats', {
      quizId: args.quizId,
      title: 'New chat',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      totalTokenCount: 0,
    });

    const systemPromptArgs = await buildQuizEditorContext(ctx, args);
    const systemPrompt = quizEditorSystemPrompt(
      systemPromptArgs.businessSummary,
      systemPromptArgs.quizSummaryTemplate
    );

    await ctx.db.insert('messages', {
      ...createSystemMessage(systemPrompt),
      chatId,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });

    await ctx.scheduler.runAfter(0, internal.quizzes.editor.actions._internalGenerateChatSummary, {
      chatId,
      prompt: args.prompt,
      userId: user.workosUserId,
    });

    return { chatId };
  },
});

export const updateChatTitle = internalMutation({
  args: {
    chatId: v.id('quizEditChats'),
    title: v.string(),
  },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.chatId, {
      title: args.title,
    });
  },
});

export const insertMessage = internalMutation({
  args: {
    chatId: v.id('quizEditChats'),
    message: v.object({
      role: v.union(v.literal('system'), v.literal('user'), v.literal('assistant')),
      parts: v.array(v.any()),
    }),
  },
  handler: async (ctx, args) => {
    await ctx.db.insert('messages', {
      ...args.message,
      chatId: args.chatId,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });
  },
});

export const updateChatTotalTokenCount = internalMutation({
  args: {
    chatId: v.id('quizEditChats'),
    totalTokenCount: v.number(),
  },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.chatId, { totalTokenCount: args.totalTokenCount });
  },
});

// Hash registry mutations for context tracking

/**
 * Update a single context hash in the registry.
 * Creates the contextHashes object if it doesn't exist.
 */
export const updateContextHash = internalMutation({
  args: {
    chatId: v.id('quizEditChats'),
    key: v.union(
      v.literal('businessSummary'),
      v.literal('quizSummary'),
      v.literal('entireQuiz'),
      v.literal('questions'),
      v.literal('welcomeScreen'),
      v.literal('results'),
      v.literal('theme'),
      v.literal('leadConfig')
    ),
    hash: v.string(),
  },
  handler: async (ctx, args) => {
    const chat = await ctx.db.get(args.chatId);
    if (!chat) {
      throw new Error('Chat not found');
    }

    const contextHashes = chat.contextHashes ?? {};
    contextHashes[args.key] = args.hash;

    await ctx.db.patch(args.chatId, { contextHashes });
  },
});

/**
 * Update a per-question hash in the questionById record.
 * Creates the contextHashes and questionById objects if they don't exist.
 */
export const updateQuestionHash = internalMutation({
  args: {
    chatId: v.id('quizEditChats'),
    questionId: v.string(),
    hash: v.string(),
  },
  handler: async (ctx, args) => {
    const chat = await ctx.db.get(args.chatId);
    if (!chat) {
      throw new Error('Chat not found');
    }

    const contextHashes = chat.contextHashes ?? {};
    const questionById = contextHashes.questionById ?? {};
    questionById[args.questionId] = args.hash;
    contextHashes.questionById = questionById;

    await ctx.db.patch(args.chatId, { contextHashes });
  },
});

/**
 * Clear context hashes from the registry.
 * If keys is provided, only clears specified keys.
 * If keys is omitted, clears entire contextHashes object.
 */
export const clearContextHashes = internalMutation({
  args: {
    chatId: v.id('quizEditChats'),
    keys: v.optional(
      v.array(
        v.union(
          v.literal('businessSummary'),
          v.literal('quizSummary'),
          v.literal('entireQuiz'),
          v.literal('questions'),
          v.literal('welcomeScreen'),
          v.literal('results'),
          v.literal('theme'),
          v.literal('leadConfig')
        )
      )
    ),
  },
  handler: async (ctx, args) => {
    const chat = await ctx.db.get(args.chatId);
    if (!chat) {
      throw new Error('Chat not found');
    }

    // If no keys specified, clear entire contextHashes
    if (!args.keys) {
      await ctx.db.patch(args.chatId, { contextHashes: undefined });
      return;
    }

    // Otherwise, clear specific keys
    const contextHashes = chat.contextHashes ?? {};
    for (const key of args.keys) {
      delete contextHashes[key];
    }

    await ctx.db.patch(args.chatId, { contextHashes });
  },
});
