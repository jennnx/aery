/**
 * Universal context injection for quiz editor chat
 *
 * Handles eager injection of businessSummary and quizSummary when they change.
 * Also prepends read-state context to inform the agent about quiz read status.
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

    // Check read-state: compute current draft hash and compare with stored hash
    const draft = await ctx.db
      .query('quizDrafts')
      .withIndex('by_quiz', q => q.eq('quizId', args.quizId))
      .unique();

    let readStateMessage: string | null = null;
    if (draft?.payload) {
      // Compute hash the same way readEntireQuiz does: JSON.stringify(payload) then hash
      const draftPayloadJson = JSON.stringify(draft.payload);
      const currentDraftHash = await computeHash(draftPayloadJson);
      const storedEntireQuizHash = chat?.contextHashes?.entireQuiz;

      if (!storedEntireQuizHash) {
        readStateMessage =
          'You have not read the quiz contents in detail yet. If appropriate to complete your task, please call the readEntireQuiz tool.';
      } else if (currentDraftHash === storedEntireQuizHash) {
        readStateMessage =
          'Your latest reading of the entire quiz tool is up-to-date with the current state of the quiz.';
      } else {
        readStateMessage =
          'The quiz has been updated since your last reading of the readEntireQuiz tool. If appropriate and needed, please call again to refresh.';
      }
    } else {
      // No draft exists yet
      readStateMessage =
        'You have not read the quiz contents in detail yet. If appropriate to complete your task, please call the readEntireQuiz tool.';
    }
    // Defer adding read-state message until we know whether we will inject anything.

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

    // Only include read-state/system updates if we actually injected any changed summaries
    if (injectedData.length > 0) {
      if (readStateMessage) {
        systemUpdates.unshift(`<read_state>\n${readStateMessage}\n</read_state>`);
      }
      const combinedSystemContent = systemUpdates.join('\n\n');
      const modifiedMessage = createUserMsgStringWithSystemPrompt({
        userContent: args.userMessage,
        systemContent: combinedSystemContent,
      });
      return {
        message: modifiedMessage,
        injectedData,
      };
    }

    // No injections -> return the original message unchanged
    return {
      message: args.userMessage,
      injectedData,
    };
  },
});
