import type { OpenRouterProviderOptions } from '@aery/ai';
import { generateObject, generateText } from 'ai';
import { v } from 'convex/values';
import { zid } from 'convex-helpers/server/zod';
import { z } from 'zod';
import { api, internal } from '../../_generated/api';
import { internalAction } from '../../_generated/server';
import { ai } from '../../lib/ai';
import { zAction } from '../../utils/zod';
import {
  buildQuestionPageContextFromDraft,
  buildWelcomePageContextFromDraft,
  composePageEditPrompt,
  loadBusinessSummary,
  loadQuizSummaryLite,
  selectPageEditSystem,
  selectPageEditUIBlock,
} from './lib';
import {
  buildFieldEditOverviewBlock,
  buildFieldEditTargetBlock,
  buildQuizOutlineBlock,
  chatSummarySystemPrompt,
  fieldEditSystemPrompt,
} from './prompts';
import { zPageEditPlanSchema } from './schema';
import type { FieldEditQuestionContext, PageEditPlan } from './types';
import { simulatePageEditPlan } from './validate';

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

function buildFieldEditBlocks(params: {
  summary: {
    title: string;
    purpose: string;
    questions: Array<{ index: number; prompt: string }>;
  };
  profileSummary?: string | null;
  targetBlock: string;
  instruction: string;
}): { system: string; prompt: string } {
  const system = fieldEditSystemPrompt();
  const overviewBlock: string = buildFieldEditOverviewBlock({
    title: params.summary.title,
    purpose: params.summary.purpose,
    questions: params.summary.questions.map(q => ({
      index: q.index,
      prompt: q.prompt,
    })),
  });
  const businessBlock: string = params.profileSummary
    ? `\n<business_summary>\n${params.profileSummary}\n</business_summary>`
    : '';
  const prompt: string = `
${overviewBlock}
${businessBlock}

${params.targetBlock}

<instruction>
${params.instruction}
</instruction>`;
  return { system, prompt };
}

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
    const summary = await loadQuizSummaryLite(ctx as any, args.quizId);
    const profileSummary = await loadBusinessSummary(ctx as any, args.businessProfileId);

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
    const { system, prompt } = buildFieldEditBlocks({
      summary,
      profileSummary,
      targetBlock,
      instruction: args.instruction,
    });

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
    const out: z.infer<typeof valueSchema> = result.object as z.infer<typeof valueSchema>;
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

// -------------------------------------------------------------
// Page-wide plan (one-shot) for question/welcome
// -------------------------------------------------------------

const generatePageEditPlan_ = zAction({
  args: z.object({
    businessProfileId: zid('businessProfiles'),
    quizId: zid('quizzes'),
    target: z.union([
      z.object({ kind: z.literal('welcome') }),
      z.object({ kind: z.literal('question'), questionId: z.string() }),
    ]),
    instruction: z.string(),
  }),
  returns: z.union([
    z.object({ ok: z.literal(true), plan: z.custom<PageEditPlan>() }),
    z.object({
      ok: z.literal(false),
      code: z.string(),
      message: z.string().optional(),
    }),
  ]),
  handler: async (ctx, args) => {
    const me = await ctx.runQuery(api.users.queries.me, {});

    const summary = await loadQuizSummaryLite(ctx as any, args.quizId);
    const businessSummary = await loadBusinessSummary(ctx as any, args.businessProfileId);

    const outlineBlock = buildQuizOutlineBlock({
      questions: summary.questions,
    });
    const uiBlock = selectPageEditUIBlock(args.target.kind);

    const pageContextBlock =
      args.target.kind === 'question'
        ? await buildQuestionPageContextFromDraft(
            ctx as any,
            args.quizId,
            (args.target as { kind: 'question'; questionId: string }).questionId
          )
        : await buildWelcomePageContextFromDraft(ctx as any, args.quizId);

    const system = selectPageEditSystem(args.target.kind);
    const overviewBlock: string = buildFieldEditOverviewBlock({
      title: summary.title,
      purpose: summary.purpose,
      questions: summary.questions.map(q => ({
        index: q.index,
        prompt: q.prompt,
      })),
    });
    const businessBlock: string = businessSummary
      ? `\n<business_summary>\n${businessSummary}\n</business_summary>`
      : '';

    const prompt: string = composePageEditPrompt({
      overviewBlock,
      outlineBlock,
      uiBlock,
      businessBlock,
      pageContextBlock,
      instruction: args.instruction,
    });

    // Tight schema for plan (imported)
    const planSchema = zPageEditPlanSchema;
    const result: { object: unknown } = await generateObject({
      model: ai.defaultModel(),
      system,
      prompt,
      schema: planSchema,
      providerOptions: {
        openrouter: {
          user: me.workosUserId,
          reasoning: { enabled: false, max_tokens: 0 },
        } as OpenRouterProviderOptions,
      },
    });

    const plan = result.object as PageEditPlan;
    if (!plan || (typeof plan === 'object' && Object.keys(plan).length === 0)) {
      return { ok: false as const, code: 'EMPTY', message: 'No plan returned' };
    }
    const sim = await simulatePageEditPlan(ctx as any, args.quizId, plan);
    if (!sim.ok) return sim;
    return { ok: true as const, plan: sim.normalizedPlan };
  },
});

export const generatePageEditPlan = generatePageEditPlan_;
