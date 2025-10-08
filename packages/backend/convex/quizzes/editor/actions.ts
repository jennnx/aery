import { v } from 'convex/values';
import { internalAction } from '../../_generated/server';
import { generateText } from 'ai';
import { ai } from '../../lib/ai';
import { chatSummarySystemPrompt } from './prompts';
import type { OpenRouterProviderOptions } from '@aery/ai';
import { internal } from '../../_generated/api';

/**
 * Ensure user owns the chat before calling this action
 */
export const _internalGenerateChatSummary = internalAction({
  args: {
    chatId: v.id('quizEditChats'),
    prompt: v.string(),
    userId: v.string(),
  },
  handler: async (ctx, args) => {
    const response = await generateText({
      model: ai.defaultModel(),
      system: chatSummarySystemPrompt(),
      prompt: args.prompt,
      providerOptions: {
        openrouter: {
          user: args.userId,
          reasoning: {
            enabled: false,
            max_tokens: 0,
          },
        } as OpenRouterProviderOptions,
      },
    });

    const title = response.text;

    await ctx.runMutation(internal.quizzes.editor.mutations.updateChatTitle, {
      chatId: args.chatId,
      title,
    });
  },
});
