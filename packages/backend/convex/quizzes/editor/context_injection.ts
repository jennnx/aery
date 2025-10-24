/**
 * Universal context injection for quiz editor chat
 *
 * Handles eager injection of businessSummary and quizSummary when they change.
 */

import { v } from 'convex/values';
import { internalQuery } from '../../_generated/server';
import { computeHash } from '../../lib/compute_hash';
import { createUserMsgStringWithSystemPrompt } from './lib';

export type InjectedContextData = {
  key: 'businessSummary' | 'quizSummary';
  data: string;
  hash: string;
};

/**
 * Prepare user message with universal context injection.
 * Checks if businessSummary or quizSummary have changed since last seen by LLM.
 * If changed, injects them into the user message.
 *
 * Internal query - caller must have already verified auth/ownership
 *
 * @returns Modified message and array of injected data with hashes
 */
export const prepareUserMessageWithUniversalContext = internalQuery({
  args: {
    chatId: v.id('quizEditChats'),
    quizId: v.id('quizzes'),
    businessProfileId: v.id('businessProfiles'),
    userMessage: v.string(),
  },
  returns: v.object({
    message: v.string(),
    injectedData: v.array(
      v.object({
        key: v.union(v.literal('businessSummary'), v.literal('quizSummary')),
        data: v.string(),
        hash: v.string(),
      })
    ),
  }),
  handler: async (ctx, args) => {
    const injectedData: InjectedContextData[] = [];
    const systemUpdates: string[] = [];

    // Get chat to check existing hashes
    const chat = await ctx.db.get(args.chatId);
    if (!chat) {
      throw new Error('Chat not found');
    }

    // Load and check businessSummary
    const businessProfile = await ctx.db.get(args.businessProfileId);
    const businessSummary = businessProfile?.summary ?? '';
    const businessHash = await computeHash(businessSummary);
    const storedBusinessHash = chat?.contextHashes?.businessSummary;

    if (businessHash !== storedBusinessHash) {
      injectedData.push({
        key: 'businessSummary',
        data: businessSummary,
        hash: businessHash,
      });
      systemUpdates.push(`<business_summary>\n${businessSummary}\n</business_summary>`);
    }

    // Load and check quizSummary
    const quiz = await ctx.db.get(args.quizId);
    if (!quiz) {
      throw new Error('Quiz not found');
    }

    const draft = await ctx.db
      .query('quizDrafts')
      .withIndex('by_quiz', q => q.eq('quizId', args.quizId))
      .unique();

    const questions = draft?.payload?.Q || [];
    const quizSummaryTemplate = `
Title: ${quiz.title}
Purpose: ${quiz.purpose}
Number of Questions: ${questions.length}
Questions:
${questions.map((q: { prompt?: string }, index: number) => `${index + 1}. ${q.prompt || ''}`).join('\n')}
`.trim();
    const quizSummaryData = JSON.stringify({
      title: quiz.title,
      purpose: quiz.purpose,
      numQuestions: questions.length,
    });
    const quizHash = await computeHash(quizSummaryData);
    const storedQuizHash = chat?.contextHashes?.quizSummary;

    if (quizHash !== storedQuizHash) {
      injectedData.push({
        key: 'quizSummary',
        data: quizSummaryData,
        hash: quizHash,
      });
      systemUpdates.push(`<quiz_summary>\n${quizSummaryTemplate}\n</quiz_summary>`);
    }

    // If nothing to inject, return original message
    if (systemUpdates.length === 0) {
      return {
        message: args.userMessage,
        injectedData: [],
      };
    }

    // Inject system updates into user message
    const combinedSystemContent = systemUpdates.join('\n\n');
    const modifiedMessage = createUserMsgStringWithSystemPrompt({
      userContent: args.userMessage,
      systemContent: combinedSystemContent,
    });

    return {
      message: modifiedMessage,
      injectedData,
    };
  },
});
