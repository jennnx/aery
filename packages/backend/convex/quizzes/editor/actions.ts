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
      prompt: `<user_message>${args.prompt}</user_message>`,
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
    // Idempotency per Generate click; required (breaking change acceptable)
    idempotencyKey: z.string(),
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
    const summary = await loadQuizSummaryLite(ctx, args.quizId);
    const profileSummary = await loadBusinessSummary(ctx, args.businessProfileId);

    // Optionally load draft when question/option context is needed
    let questionContext: FieldEditQuestionContext = null;
    if (args.target.kind === 'question' || args.target.kind === 'option') {
      const draft = await ctx.runQuery(api.quizzes.queries.getDraft, {
        quizId: args.quizId,
      });

      // Type-safe extraction of questions array from draft
      const questions: Array<{
        id?: string;
        prompt?: string;
        hintText?: string;
        options?: Array<{ label?: string }>;
      }> = [];

      if (Array.isArray(draft?.payload?.Q)) {
        for (const item of draft.payload.Q) {
          if (item && typeof item === 'object') {
            // Extract fields with type checking, handling options specially
            const extracted: {
              id?: string;
              prompt?: string;
              hintText?: string;
              options?: Array<{ label?: string }>;
            } = {
              id: 'id' in item && typeof item.id === 'string' ? item.id : undefined,
              prompt: 'prompt' in item && typeof item.prompt === 'string' ? item.prompt : undefined,
              hintText:
                'hintText' in item && typeof item.hintText === 'string' ? item.hintText : undefined,
            };

            // Handle options array if present
            if ('options' in item && Array.isArray(item.options)) {
              extracted.options = item.options;
            }

            questions.push(extracted);
          }
        }
      }

      // Type is already narrowed by the if condition above
      const questionId = args.target.questionId;
      const q = questions.find(x => x?.id === questionId);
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
    // Validate the result object matches our schema
    const parsed = valueSchema.safeParse(result.object);
    if (!parsed.success) {
      throw new Error('Invalid response from AI model');
    }
    const value: string = (parsed.data.value ?? '').trim();
    // Record zero-cost inline edit usage for analytics after successful generation attempt
    // (regardless of EMPTY/NO_CHANGE), but do not record if the action throws.
    try {
      await ctx.runMutation(internal.billing.usage.mutations.consume, {
        event: {
          eventType: 'MAGIC_EDIT_INLINE',
          userId: me.workosUserId,
          businessProfileId: args.businessProfileId,
          quizId: args.quizId,
          idempotencyKey: args.idempotencyKey,
        },
      });
    } catch (error) {
      // Best-effort only: log but do not block returning suggestion
      console.error('Failed to record MAGIC_EDIT_INLINE usage:', {
        userId: me.workosUserId,
        quizId: args.quizId,
        error: error instanceof Error ? error.message : String(error),
      });
    }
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
    // Idempotency per Generate click; required (breaking change acceptable)
    idempotencyKey: z.string(),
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

    const summary = await loadQuizSummaryLite(ctx, args.quizId);
    const businessSummary = await loadBusinessSummary(ctx, args.businessProfileId);

    const outlineBlock = buildQuizOutlineBlock({
      questions: summary.questions,
    });
    const uiBlock = selectPageEditUIBlock(args.target.kind);

    const pageContextBlock =
      args.target.kind === 'question'
        ? await buildQuestionPageContextFromDraft(ctx, args.quizId, args.target.questionId)
        : await buildWelcomePageContextFromDraft(ctx, args.quizId);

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

    // Validate the result object matches our plan schema
    const planResult = zPageEditPlanSchema.safeParse(result.object);
    if (!planResult.success) {
      return { ok: false as const, code: 'INVALID', message: 'Invalid plan from AI model' };
    }
    const plan = planResult.data;

    if (!plan || (typeof plan === 'object' && Object.keys(plan).length === 0)) {
      return { ok: false as const, code: 'EMPTY', message: 'No plan returned' };
    }
    const sim = await simulatePageEditPlan(ctx, args.quizId, plan);
    if (!sim.ok) return sim;

    // Record usage for page-wide magic edit only after successful generation
    try {
      await ctx.runMutation(internal.billing.usage.mutations.consume, {
        event: {
          eventType: 'MAGIC_EDIT_PAGE',
          userId: me.workosUserId,
          businessProfileId: args.businessProfileId,
          quizId: args.quizId,
          idempotencyKey: args.idempotencyKey,
        },
      });
    } catch (error) {
      // Best-effort only: log but do not block returning the plan
      console.error('Failed to record MAGIC_EDIT_PAGE usage:', {
        userId: me.workosUserId,
        quizId: args.quizId,
        error: error instanceof Error ? error.message : String(error),
      });
    }
    return { ok: true as const, plan: sim.normalizedPlan };
  },
});

export const generatePageEditPlan = generatePageEditPlan_;
