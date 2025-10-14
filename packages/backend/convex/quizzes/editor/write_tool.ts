/**
 * Write tool for quiz editor AI agent: proposeQuizEdit
 *
 * Accepts a declarative description of desired quiz state changes.
 * Validates freshness, classifies operations, and applies changes in DURI order.
 */

import type { ParsedQuestionOperations, Question, QuizDraftPayload } from '@aery/types';
import {
  LikertQuestionPartialSchema,
  MultiQuestionPartialSchema,
  NumberQuestionPartialSchema,
  ProposeQuizEditArgsSchema,
  SingleQuestionPartialSchema,
  TextQuestionPartialSchema,
} from '@aery/types';
import { z } from 'zod';
import type { Doc, Id } from '../../_generated/dataModel';
import type { MutationCtx } from '../../_generated/server';
import { zInternalMutation } from '../../utils/zod';
import { computeHash } from './lib';

/**
 * Main write tool: accepts partial quiz edits and applies them
 */
export const proposeQuizEdit = zInternalMutation({
  args: ProposeQuizEditArgsSchema,
  returns: z.union([
    z.object({ ok: z.literal(true) }),
    z.object({ ok: z.literal(false), error: z.string() }),
  ]),
  handler: async (ctx, args) => {
    // Validate at least one section is being edited
    if (!args.proposal.Q && !args.proposal.C && !args.proposal.results) {
      return {
        ok: false as const,
        error: 'Proposal must include at least one of: Q, C, or results',
      };
    }

    // Fetch draft and chat
    const fetchResult = await fetchDraftAndChat(ctx, args.quizId, args.chatId);
    if (!fetchResult.ok) {
      return fetchResult;
    }
    const { draft, chat } = fetchResult;

    // Validate freshness
    const freshnessCheck = await validateFreshness(
      draft,
      chat,
      args.proposal,
      args.freshnessHashes
    );
    if (!freshnessCheck.ok) {
      return freshnessCheck;
    }

    // Apply changes
    const applyResult = await applyProposalChanges(
      draft.payload as QuizDraftPayload,
      args.proposal
    );
    if (!applyResult.ok) {
      return applyResult;
    }

    // Update draft
    await ctx.db.patch(draft._id, {
      payload: applyResult.payload,
      updatedAt: Date.now(),
    });

    // Clear stale hashes
    const clearedHashes = clearStaleHashes(chat.contextHashes, args.proposal);
    await ctx.db.patch(args.chatId, {
      contextHashes: clearedHashes,
    });

    return { ok: true as const };
  },
});

/**
 * Fetch draft and chat documents with error handling
 */
async function fetchDraftAndChat(
  ctx: MutationCtx,
  quizId: Id<'quizzes'>,
  chatId: Id<'quizEditChats'>
): Promise<
  { ok: true; draft: Doc<'quizDrafts'>; chat: Doc<'quizEditChats'> } | { ok: false; error: string }
> {
  const draft = await ctx.db
    .query('quizDrafts')
    .withIndex('by_quiz', q => q.eq('quizId', quizId))
    .unique();

  if (!draft) {
    return { ok: false as const, error: `No draft found for quiz ${quizId}` };
  }

  const chat = await ctx.db.get(chatId);
  if (!chat) {
    return { ok: false as const, error: 'Chat not found' };
  }

  return { ok: true as const, draft, chat };
}

/**
 * Apply proposal changes to payload
 */
async function applyProposalChanges(
  currentPayload: QuizDraftPayload,
  proposal: { Q?: unknown; C?: unknown; results?: unknown }
): Promise<{ ok: true; payload: QuizDraftPayload } | { ok: false; error: string }> {
  const newPayload = { ...currentPayload };

  // Process questions if provided
  if (proposal.Q) {
    const questionResult = await processQuestionOperations(
      newPayload.Q || [],
      proposal.Q as unknown[]
    );

    if (!questionResult.ok) {
      return questionResult;
    }

    newPayload.Q = questionResult.questions as QuizDraftPayload['Q'];
  }

  // Process config if provided (deep merge)
  if (proposal.C) {
    newPayload.C = deepMerge(newPayload.C || {}, proposal.C) as QuizDraftPayload['C'];
  }

  // Process results if provided (deep merge)
  if (proposal.results) {
    newPayload.results = deepMerge(
      newPayload.results || {},
      proposal.results
    ) as QuizDraftPayload['results'];
  }

  return { ok: true, payload: newPayload };
}

/**
 * Clear stale hashes based on which sections were edited.
 * Follows the rule: editing any section invalidates entireQuiz hash.
 */
function clearStaleHashes(
  contextHashes: Doc<'quizEditChats'>['contextHashes'],
  proposal: { Q?: unknown; C?: unknown; results?: unknown }
): Doc<'quizEditChats'>['contextHashes'] {
  if (!contextHashes) return undefined;

  const clearedHashes = { ...contextHashes };

  if (proposal.Q) {
    delete clearedHashes.questions;
    delete clearedHashes.questionById;
    delete clearedHashes.entireQuiz;
  }

  if (proposal.C) {
    delete clearedHashes.welcomeScreen;
    delete clearedHashes.theme;
    delete clearedHashes.leadConfig;
    delete clearedHashes.entireQuiz;
  }

  if (proposal.results) {
    delete clearedHashes.results;
    delete clearedHashes.entireQuiz;
  }

  return clearedHashes;
}

/**
 * Helper to validate a single section's hash freshness.
 * Checks: provided hash exists, matches stored hash, matches current data.
 */
async function validateSectionFreshness(
  currentData: unknown,
  storedHash: unknown,
  providedHash: unknown,
  sectionName: string,
  readToolName: string,
  requireHash: boolean
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (requireHash && !providedHash) {
    return {
      ok: false,
      error: `Missing freshness hash for ${sectionName}. Call ${readToolName}() first.`,
    };
  }

  if (!providedHash) {
    return { ok: true }; // Optional hash not provided, skip validation
  }

  const currentHash = await computeHash(JSON.stringify(currentData));

  if (providedHash !== storedHash) {
    return {
      ok: false,
      error: `Stale data detected: stored hash does not match provided hash. Call ${readToolName}() again.`,
    };
  }

  if (providedHash !== currentHash) {
    return {
      ok: false,
      error: `Stale data detected: ${sectionName} has changed since you last read them. Call ${readToolName}() again.`,
    };
  }

  return { ok: true };
}

/**
 * Validate that provided hashes match current data
 */
async function validateFreshness(
  draft: { payload: { Q?: unknown[]; C?: unknown; results?: unknown } },
  chat: { contextHashes?: Record<string, unknown> },
  proposal: { Q?: unknown; C?: unknown; results?: unknown },
  providedHashes: Record<string, unknown>
): Promise<{ ok: true } | { ok: false; error: string }> {
  // Validate questions section
  if (proposal.Q) {
    const check = await validateSectionFreshness(
      draft.payload.Q || [],
      chat.contextHashes?.questions,
      providedHashes.questions,
      'questions',
      'readQuestions',
      true // Hash required for Q
    );
    if (!check.ok) return check;
  }

  // Validate config section
  if (proposal.C) {
    const check = await validateSectionFreshness(
      draft.payload.C,
      chat.contextHashes?.welcomeScreen,
      providedHashes.welcomeScreen,
      'config',
      'readWelcomeScreen',
      false // Hash optional for C
    );
    if (!check.ok) return check;
  }

  // Validate results section
  if (proposal.results) {
    const check = await validateSectionFreshness(
      draft.payload.results,
      chat.contextHashes?.results,
      providedHashes.results,
      'results',
      'readResults',
      false // Hash optional for results
    );
    if (!check.ok) return check;
  }

  return { ok: true };
}

/**
 * Step 1: Process delete operations
 */
function processDeletes(
  questions: Array<{ id: string; [key: string]: unknown }>,
  deletes: Array<{ id: string }>
): Array<{ id: string; [key: string]: unknown }> {
  return questions.filter(q => !deletes.some(del => del.id === q.id));
}

/**
 * Step 2: Process update operations with discriminated validation
 */
function processUpdates(
  questions: Array<{ id: string; [key: string]: unknown }>,
  updates: Array<{ id: string; fields: Record<string, unknown> }>
):
  | { ok: true; questions: Array<{ id: string; [key: string]: unknown }> }
  | { ok: false; error: string } {
  for (const update of updates) {
    const question = questions.find(q => q.id === update.id) as Question | undefined;
    if (!question) {
      return {
        ok: false,
        error: `Cannot update question ${update.id}: not found after deletes`,
      };
    }

    const newType = update.fields.type as Question['type'] | undefined;
    const isTypeChange = newType !== undefined && newType !== question.type;

    // Determine which schema to validate against
    const targetType = isTypeChange ? newType : question.type;
    const partialSchema =
      targetType === 'single'
        ? SingleQuestionPartialSchema
        : targetType === 'multi'
          ? MultiQuestionPartialSchema
          : targetType === 'likert'
            ? LikertQuestionPartialSchema
            : targetType === 'text'
              ? TextQuestionPartialSchema
              : NumberQuestionPartialSchema;

    // Validate fields against the appropriate schema
    const validationResult = partialSchema.safeParse(update.fields);
    if (!validationResult.success) {
      const errorMessages = validationResult.error.issues
        .map(issue => `${issue.path.join('.')}: ${issue.message}`)
        .join(', ');
      return {
        ok: false,
        error: `Invalid update for question ${update.id} (type: ${targetType}): ${errorMessages}`,
      };
    }

    // Handle type changes with automatic cleanup
    if (isTypeChange) {
      const cleanedQuestion = applyTypeChange(question, newType);
      Object.assign(question, cleanedQuestion, update.fields);
    } else {
      Object.assign(question, update.fields);
    }
  }
  return { ok: true, questions };
}

/**
 * Apply type change cleanup logic
 * Removes incompatible fields when question type changes
 */
function applyTypeChange(question: Question, newType: Question['type']): Partial<Question> {
  // Preserve common fields
  const base = {
    id: question.id,
    prompt: question.prompt,
    hintText: question.hintText,
    required: question.required,
    images: question.images,
  };

  // Type-specific defaults and cleanup
  if (newType === 'single' || newType === 'multi') {
    // Preserve options if coming from single/multi, otherwise create defaults
    const hasOptions = question.type === 'single' || question.type === 'multi';
    return {
      ...base,
      type: newType,
      options: hasOptions
        ? (question as Extract<Question, { type: 'single' | 'multi' }>).options
        : [],
      allowCustomInput: question.allowCustomInput ?? false,
      validation: newType === 'multi' ? { minSelections: 0, maxSelections: 0 } : undefined,
    };
  }

  if (newType === 'likert') {
    return {
      ...base,
      type: 'likert',
      validation: { min: 1, max: 5 },
      allowCustomInput: false,
      leftLabel: 'Strongly Disagree',
      rightLabel: 'Strongly Agree',
    };
  }

  if (newType === 'text') {
    return {
      ...base,
      type: 'text',
      validation: { minLength: 0, maxLength: 280 },
      allowCustomInput: true,
      placeholder: undefined,
    };
  }

  if (newType === 'number') {
    return {
      ...base,
      type: 'number',
      validation: {},
      allowCustomInput: true,
      placeholder: undefined,
    };
  }

  return base;
}

/**
 * Step 3: Process reorder operations
 */
function processReorders(
  questions: Array<{ id: string; [key: string]: unknown }>,
  reorders: Array<{ id: string; newIndex: number; fields?: Record<string, unknown> }>
):
  | { ok: true; questions: Array<{ id: string; [key: string]: unknown }> }
  | { ok: false; error: string } {
  for (const reorder of reorders) {
    const currentIndex = questions.findIndex(q => q.id === reorder.id);
    if (currentIndex === -1) {
      return {
        ok: false,
        error: `Cannot reorder question ${reorder.id}: not found`,
      };
    }

    const questionToMove = questions[currentIndex];
    if (!questionToMove) {
      return {
        ok: false,
        error: `Question at index ${currentIndex} not found`,
      };
    }

    // Apply field updates if provided
    if (reorder.fields) {
      Object.assign(questionToMove, reorder.fields);
    }

    // Move to new index
    questions.splice(currentIndex, 1);
    questions.splice(reorder.newIndex, 0, questionToMove);
  }

  return { ok: true, questions };
}

/**
 * Step 4: Process insert operations
 */
function processInserts(
  questions: Array<{ id: string; [key: string]: unknown }>,
  inserts: Array<{
    id: string;
    insertAfter: string | 'start' | 'end';
    question: Record<string, unknown>;
  }>
):
  | { ok: true; questions: Array<{ id: string; [key: string]: unknown }> }
  | { ok: false; error: string } {
  const placeholderMap = new Map<string, string>();

  for (const insert of inserts) {
    // Generate real ID
    const realId = generateSecureId();
    placeholderMap.set(insert.id, realId);

    // Replace placeholder ID in question
    const newQuestion = { ...insert.question, id: realId } as {
      id: string;
      [key: string]: unknown;
    };

    // Replace placeholder IDs in options if present
    const questionWithOptions = newQuestion as { options?: Array<{ id?: string }> };
    if (questionWithOptions.options && Array.isArray(questionWithOptions.options)) {
      questionWithOptions.options = questionWithOptions.options.map(opt => ({
        ...opt,
        id: opt.id && isPlaceholderId(opt.id) ? generateSecureId() : opt.id,
      }));
    }

    // Determine insert position
    let insertIndex: number;
    if (insert.insertAfter === 'start') {
      insertIndex = 0;
    } else if (insert.insertAfter === 'end') {
      insertIndex = questions.length;
    } else {
      // Look for existing question ID or previously inserted placeholder
      const realAfter = placeholderMap.get(insert.insertAfter) || insert.insertAfter;
      const afterIndex = questions.findIndex(q => q.id === realAfter);
      if (afterIndex === -1) {
        return {
          ok: false,
          error: `Cannot insert after ${insert.insertAfter}: reference not found`,
        };
      }
      insertIndex = afterIndex + 1;
    }

    questions.splice(insertIndex, 0, newQuestion);
  }

  return { ok: true, questions };
}

/**
 * Process question operations in DURI order
 */
async function processQuestionOperations(
  currentQuestions: unknown[],
  operations: unknown[]
): Promise<{ ok: true; questions: unknown[] } | { ok: false; error: string }> {
  // Classify operations
  const parsed = classifyQuestionOperations(operations);

  // Validate no conflicts
  const conflictCheck = validateNoConflicts(parsed);
  if (!conflictCheck.ok) {
    return conflictCheck;
  }

  // Deep clone current questions
  let questions = JSON.parse(JSON.stringify(currentQuestions)) as Array<{
    id: string;
    [key: string]: unknown;
  }>;

  // Step 1: Process deletes
  questions = processDeletes(questions, parsed.deletes);

  // Step 2: Process updates
  const updateResult = processUpdates(questions, parsed.updates);
  if (!updateResult.ok) {
    return updateResult;
  }
  questions = updateResult.questions;

  // Step 3: Process reorders
  const reorderResult = processReorders(questions, parsed.reorders);
  if (!reorderResult.ok) {
    return reorderResult;
  }
  questions = reorderResult.questions;

  // Step 4: Process inserts
  const insertResult = processInserts(questions, parsed.inserts);
  if (!insertResult.ok) {
    return insertResult;
  }
  questions = insertResult.questions;

  return { ok: true, questions };
}

/**
 * Classify question operations by type
 */
function classifyQuestionOperations(operations: unknown[]): ParsedQuestionOperations {
  const parsed: ParsedQuestionOperations = {
    deletes: [],
    updates: [],
    reorders: [],
    inserts: [],
  };

  for (const op of operations) {
    const obj = op as Record<string, unknown>;

    if (obj._delete === true) {
      parsed.deletes.push({ id: obj.id as string });
    } else if (obj._insertAfter !== undefined) {
      const { id, _insertAfter, ...question } = obj;
      parsed.inserts.push({
        id: id as string,
        insertAfter: _insertAfter as string | 'start' | 'end',
        question,
      });
    } else if (obj._newIndex !== undefined) {
      const { id, _newIndex, ...fields } = obj;
      parsed.reorders.push({
        id: id as string,
        newIndex: _newIndex as number,
        fields: Object.keys(fields).length > 0 ? fields : undefined,
      });
    } else {
      // Update operation
      const { id, ...fields } = obj;
      parsed.updates.push({
        id: id as string,
        fields,
      });
    }
  }

  return parsed;
}

/**
 * Validate no conflicting operations
 */
function validateNoConflicts(
  parsed: ParsedQuestionOperations
): { ok: true } | { ok: false; error: string } {
  const allIds = new Set<string>();
  const deleteIds = new Set(parsed.deletes.map(d => d.id));
  const updateIds = new Set(parsed.updates.map(u => u.id));
  const reorderIds = new Set(parsed.reorders.map(r => r.id));

  // Check for duplicates within same operation type
  for (const id of [...deleteIds, ...updateIds, ...reorderIds]) {
    if (allIds.has(id)) {
      return { ok: false as const, error: `Duplicate operation for question ${id}` };
    }
    allIds.add(id);
  }

  // Check for conflicts between operation types
  for (const id of deleteIds) {
    if (updateIds.has(id) || reorderIds.has(id)) {
      return {
        ok: false as const,
        error: `Cannot delete and update/reorder question ${id} in same operation`,
      };
    }
  }

  return { ok: true as const };
}

/**
 * Generate a cryptographically secure ID
 */
function generateSecureId(): string {
  const array = new Uint8Array(16);
  crypto.getRandomValues(array);
  return Array.from(array, b => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Check if an ID is a placeholder (human-readable like "q_new_budget")
 */
function isPlaceholderId(id: string): boolean {
  // Placeholder IDs typically start with letters and contain underscores
  // Real IDs are hexadecimal
  return !/^[0-9a-f]{32}$/.test(id);
}

/**
 * Deep merge two objects
 */
function deepMerge(target: unknown, source: unknown): unknown {
  if (typeof target !== 'object' || target === null) {
    return source;
  }
  if (typeof source !== 'object' || source === null) {
    return source;
  }

  const result = { ...target } as Record<string, unknown>;
  const sourceObj = source as Record<string, unknown>;

  for (const key in sourceObj) {
    if (
      typeof sourceObj[key] === 'object' &&
      sourceObj[key] !== null &&
      !Array.isArray(sourceObj[key])
    ) {
      result[key] = deepMerge(result[key], sourceObj[key]);
    } else {
      result[key] = sourceObj[key];
    }
  }

  return result;
}
