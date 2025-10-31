/**
 * Read and write tools for quiz editor AI agent
 *
 * These tools allow the LLM to fetch quiz data on-demand and automatically
 * update the hash registry to track freshness for subsequent write operations.
 */

import type { QuizDraftPayload } from '@aery/types';
import { zid } from 'convex-helpers/server/zod';
import type { Operation, PatchResult } from 'fast-json-patch';
import { applyPatch, deepClone } from 'fast-json-patch';
import type { z } from 'zod';
import type { Id } from '../../_generated/dataModel';
import type { MutationCtx } from '../../_generated/server';
import { computeHash } from '../../lib/compute_hash';
import { zInternalMutation } from '../../utils/zod';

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
 * Read the entire quiz draft payload.
 * Returns complete payload and stores hash.
 * This is token-expensive and should be used sparingly.
 */
export const readEntireQuiz = zInternalMutation({
  args: {
    chatId: zid('quizEditChats'),
    quizId: zid('quizzes'),
  },
  handler: async (ctx, args) => {
    const { data, hash } = await createReadToolHandler(ctx, args, payload => payload, 'entireQuiz');
    return { payload: data, hash };
  },
});

/**
 * Apply JSON Patch directives to an unknown object and validate the result.
 *
 * @param patch - Valid JSON Patch directives (RFC 6902)
 * @param target - Unknown object to apply the patch to
 * @param validator - Zod validator to validate the patched result
 * @returns Discriminated union: `{ ok: true, result: T }` on success, or `{ ok: false, error: string }` with descriptive error message
 */
export function applyJSONPatch<T>(
  patch: Operation[],
  target: unknown,
  validator: z.ZodType<T>
): { ok: true; result: T } | { ok: false; error: string } {
  console.log('applyJSONPatch', patch);

  // Validate that target is a plain object or array (JSON Patch requires this)
  if (target === null || target === undefined) {
    return {
      ok: false,
      error: `Cannot apply JSON Patch to ${target === null ? 'null' : 'undefined'}. Target must be a plain object or array.`,
    };
  }

  if (typeof target !== 'object') {
    return {
      ok: false,
      error: `Cannot apply JSON Patch to primitive value of type ${typeof target}. Target must be a plain object or array.`,
    };
  }

  // Deep clone the target to avoid mutating the original
  let targetClone: unknown;
  try {
    targetClone = deepClone(target);
  } catch (error) {
    return {
      ok: false,
      error: `Failed to clone target object: ${error instanceof Error ? error.message : String(error)}. The target may contain non-serializable values.`,
    };
  }

  // Apply the patch
  let patchResult: PatchResult<unknown>;
  try {
    patchResult = applyPatch(targetClone, patch, true, false, true);
  } catch (error) {
    const patchError = error as {
      name?: string;
      message?: string;
      index?: number;
      operation?: Operation;
    };
    const operationIndex = patchError.index ?? 'unknown';
    const operationPath = patchError.operation?.path ?? 'unknown path';
    const operationOp = patchError.operation?.op ?? 'unknown operation';

    console.error(patchError);

    return {
      ok: false,
      error: `JSON Patch application failed at operation ${operationIndex} (${operationOp} at "${operationPath}"): ${patchError.message ?? String(error)}. Please verify the patch operations are valid and the target structure matches expected paths.`,
    };
  }

  // Get the final patched document
  const patchedDocument = patchResult.newDocument;

  // Validate the patched result with Zod
  const validationResult = validator.safeParse(patchedDocument);

  if (!validationResult.success) {
    const errors = validationResult.error.issues.map(issue => {
      const path = issue.path.length > 0 ? issue.path.join('.') : 'root';
      return `${path}: ${issue.message}`;
    });

    return {
      ok: false,
      error: `Validation failed after applying patch. The patched document does not match the expected schema:\n${errors.join('\n')}\n\nThis may indicate that the patch operations produced an invalid structure. Please review the patch and ensure it maintains schema compliance.`,
    };
  }

  return {
    ok: true,
    result: validationResult.data,
  };
}
