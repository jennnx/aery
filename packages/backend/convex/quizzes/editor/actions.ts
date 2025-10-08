import { v } from 'convex/values';
import { internalAction } from '../../_generated/server';
import { generateText, generateObject } from 'ai';
import { ai } from '../../lib/ai';
import { chatSummarySystemPrompt } from './prompts';
import type { OpenRouterProviderOptions } from '@aery/ai';
import { api, internal } from '../../_generated/api';
import { z } from 'zod';
import { zAction } from '../../utils/zod';
import { zid } from 'convex-helpers/server/zod';
import {
  fieldEditSystemPrompt,
  buildFieldEditOverviewBlock,
  buildFieldEditTargetBlock,
} from './prompts';
import type { FieldEditQuestionContext } from './types';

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

// -------------------------------------------------------------
// Field Chip (one-shot) suggestion action (non-streaming)
// -------------------------------------------------------------

export const generateFieldEditSuggestion = zAction({
  args: z.object({
    businessProfileId: zid('businessProfiles'),
    quizId: zid('quizzes'),
    target: z.union([
      z.object({
        kind: z.literal('welcome'),
        field: z.enum(['title', 'subtitle', 'ctaLabel']),
      }),
      z.object({
        kind: z.literal('question'),
        questionId: z.string(),
        field: z.enum(['prompt', 'hintText']),
      }),
      z.object({
        kind: z.literal('option'),
        questionId: z.string(),
        optionIndex: z.number().int().min(0),
        field: z.literal('label'),
      }),
    ]),
    currentValue: z.string(),
    instruction: z.string(),
  }),
  returns: z.union([
    z.object({ ok: z.literal(true), value: z.string() }),
    z.object({
      ok: z.literal(false),
      code: z.string(),
      message: z.string().optional(),
    }),
  ]),
  handler: async (ctx, args) => {
    // Explicit auth read (in addition to guarded queries below)
    const me = await ctx.runQuery(api.users.queries.me, {});
    // Load quiz overview (title, purpose, list of question prompts)
    const summary: {
      title: string;
      purpose: string;
      numQuestions: number;
      questions: Array<{ index: number; prompt: string }>;
    } = await ctx.runQuery(api.quizzes.queries.getQuizSummary, {
      quizId: args.quizId,
    });

    // Business profile summary (optional)
    const profile: { summary?: string } | null = await ctx.runQuery(
      api.businessProfiles.queries.getBusinessProfileById,
      { businessProfileId: args.businessProfileId }
    );

    // Optionally load draft when question/option context is needed
    let questionContext: FieldEditQuestionContext = null;
    if (args.target.kind === 'question' || args.target.kind === 'option') {
      const draft = await ctx.runQuery(api.quizzes.queries.getDraft, {
        quizId: args.quizId,
      });
      const questions: Array<{
        id?: string;
        prompt?: string;
        hintText?: string;
        options?: Array<{ label?: string }>;
      }> = Array.isArray(draft?.payload?.Q)
        ? (draft?.payload?.Q as unknown as Array<{
            id?: string;
            prompt?: string;
            hintText?: string;
            options?: Array<{ label?: string }>;
          }>)
        : [];
      const target = args.target as { questionId: string };
      const q = questions.find(x => x?.id === target.questionId);
      if (q) {
        const optionLabels = Array.isArray(q.options)
          ? q.options.map(o => o?.label ?? '').filter(Boolean)
          : undefined;
        questionContext = {
          prompt: q.prompt ?? undefined,
          hintText: q.hintText ?? undefined,
          optionLabels,
        };
      }
    }

    const system = fieldEditSystemPrompt();

    const overviewBlock: string = buildFieldEditOverviewBlock({
      title: summary.title,
      purpose: summary.purpose,
      questions: summary.questions.map(q => ({
        index: q.index,
        prompt: q.prompt,
      })),
    });

    const businessBlock: string = profile
      ? `\n<business_summary>\n${profile.summary ?? ''}\n</business_summary>`
      : '';

    const targetBlock: string = buildFieldEditTargetBlock({
      target:
        args.target.kind === 'welcome'
          ? { kind: 'welcome', field: args.target.field }
          : args.target.kind === 'question'
            ? {
                kind: 'question',
                field: args.target.field,
                questionId: args.target.questionId,
              }
            : {
                kind: 'option',
                field: 'label',
                questionId: args.target.questionId,
                optionIndex: args.target.optionIndex,
              },
      currentValue: args.currentValue,
      questionContext,
    });

    const prompt: string = `
${overviewBlock}
${businessBlock}

${targetBlock}

<instruction>
${args.instruction}
</instruction>`;

    const valueSchema = z.object({ value: z.string().min(1) });
    const result = await generateObject({
      model: ai.defaultModel(),
      system,
      prompt,
      schema: valueSchema,
      providerOptions: {
        openrouter: {
          user: me.workosUserId,
          reasoning: {
            enabled: false,
            max_tokens: 0,
          },
        } as OpenRouterProviderOptions,
      },
    });
    const out: z.infer<typeof valueSchema> = result.object as z.infer<
      typeof valueSchema
    >;
    const value: string = (out.value ?? '').trim();
    const prev = (args.currentValue ?? '').trim();
    if (value.length === 0) {
      return {
        ok: false as const,
        code: 'EMPTY',
        message: 'No suggestion generated',
      };
    }
    if (value === prev) {
      return {
        ok: false as const,
        code: 'NO_CHANGE',
        message: 'Suggestion is identical',
      };
    }

    return { ok: true as const, value };
  },
});
