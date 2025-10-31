import { QuizDraftPayloadSchema } from '@aery/types';
import { zid } from 'convex-helpers/server/zod';
import z from 'zod';
import type { Id } from '../../_generated/dataModel';
import { ensureQuizOwnedBy } from '../../users/ownership';
import { requireAuth } from '../../users/utils';
import { zInternalMutation, zMutation } from '../../utils/zod';

export const getDraftSuggestion = zInternalMutation({
  args: {
    suggestionId: zid('quizDraftSuggestions'),
  },
  handler: async (ctx, args) => {
    const me = await requireAuth(ctx);
    const draftSuggestion = await ctx.db.get(args.suggestionId);
    if (!draftSuggestion) return null;
    await ensureQuizOwnedBy(ctx, draftSuggestion.quizId, me.workosUserId);
    return QuizDraftPayloadSchema.parse(draftSuggestion.draftPayload);
  },
});

export const saveDraftSuggestion = zInternalMutation({
  args: {
    draft: z.unknown(),
    quizId: zid('quizzes'),
  },
  handler: async (
    ctx,
    args
  ): Promise<
    { ok: true; suggestionId: Id<'quizDraftSuggestions'> } | { ok: false; error: string }
  > => {
    const parsed = QuizDraftPayloadSchema.safeParse(args.draft);
    if (!parsed.success) {
      return { ok: false, error: parsed.error.message };
    }
    const suggestionId = await ctx.db.insert('quizDraftSuggestions', {
      draftPayload: parsed.data,
      quizId: args.quizId,
    });
    return { ok: true, suggestionId };
  },
});

export const deleteDraftSuggestion = zInternalMutation({
  args: {
    suggestionId: zid('quizDraftSuggestions'),
  },
  handler: async (ctx, args): Promise<{ ok: true } | { ok: false; error: string }> => {
    const me = await requireAuth(ctx);

    const draftSuggestion = await ctx.db.get(args.suggestionId);
    if (!draftSuggestion) {
      return { ok: false, error: 'Draft suggestion not found' };
    }

    await ensureQuizOwnedBy(ctx, draftSuggestion.quizId, me.workosUserId);

    try {
      await ctx.db.delete(args.suggestionId);
      return { ok: true };
    } catch {
      return { ok: false, error: 'Failed to delete draft suggestion' };
    }
  },
});

/**
 * Commit a draft suggestion by applying it to the working draft and deleting the suggestion.
 */
export const commitDraftSuggestion = zMutation({
  args: {
    suggestionId: zid('quizDraftSuggestions'),
  },
  handler: async (
    ctx,
    args
  ): Promise<
    { ok: true; draftId: Id<'quizDrafts'>; updatedAt: number } | { ok: false; error: string }
  > => {
    const me = await requireAuth(ctx);

    // Step 1: Fetch the draft suggestion
    const draftSuggestion = await ctx.db.get(args.suggestionId);
    if (!draftSuggestion) {
      return { ok: false, error: 'Draft suggestion not found' };
    }

    // Step 2: Ensure ownership
    await ensureQuizOwnedBy(ctx, draftSuggestion.quizId, me.workosUserId);

    // Step 3: Parse and validate the payload
    const parsed = QuizDraftPayloadSchema.safeParse(draftSuggestion.draftPayload);
    if (!parsed.success) {
      return { ok: false, error: `Invalid draft payload: ${parsed.error.message}` };
    }

    const updatedAt = Date.now();

    // Step 4: Overwrite the current working draft
    const existing = await ctx.db
      .query('quizDrafts')
      .withIndex('by_quiz', q => q.eq('quizId', draftSuggestion.quizId))
      .unique();

    let draftId: Id<'quizDrafts'>;
    if (existing) {
      await ctx.db.patch(existing._id, {
        payload: parsed.data,
        updatedAt,
        updatedBy: me.workosUserId,
      });
      draftId = existing._id;
    } else {
      draftId = await ctx.db.insert('quizDrafts', {
        quizId: draftSuggestion.quizId,
        updatedAt,
        updatedBy: me.workosUserId,
        payload: parsed.data,
      });
    }

    // Step 5: Delete the suggestion
    try {
      await ctx.db.delete(args.suggestionId);
    } catch {
      // If deletion fails, we've already updated the draft, so log but don't fail
      // The suggestion will be orphaned but the draft is updated
    }

    return { ok: true, draftId, updatedAt };
  },
});
