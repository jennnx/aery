import type { QuizDraftPayload } from '@aery/types';
import { api } from '../../_generated/api';
import type { Id } from '../../_generated/dataModel';
import type { ActionCtx, MutationCtx } from '../../_generated/server';
import {
  buildQuestionPageContextBlock,
  buildQuestionUIOverviewBlock,
  buildWelcomePageContextBlock,
  buildWelcomeUIOverviewBlock,
  pageEditSystemPrompt,
} from './prompts';

export type QuizEditorContext = {
  businessSummary: string;
  quizSummaryTemplate: string;
};

export async function buildQuizEditorContext(
  ctx: MutationCtx,
  args: { businessProfileId: Id<'businessProfiles'>; quizId: Id<'quizzes'> }
): Promise<QuizEditorContext> {
  const businessProfile = await ctx.runQuery(api.businessProfiles.queries.getBusinessProfileById, {
    businessProfileId: args.businessProfileId,
  });
  const quizSummary = await ctx.runQuery(api.quizzes.queries.getQuizSummary, {
    quizId: args.quizId,
  });
  const businessSummary = businessProfile?.summary ?? '';
  const quizSummaryTemplate = `
Title: ${quizSummary.title}
Purpose: ${quizSummary.purpose}
Number of Questions: ${quizSummary.numQuestions}
Questions:
${quizSummary.questions
  .map((q: { index: number; prompt: string }) => `${q.index + 1}. ${q.prompt}`)
  .join('\n')}
`.trim();

  return { businessSummary, quizSummaryTemplate };
}

export const createSystemMessage = (prompt: string) => ({
  role: 'system' as const,
  parts: [
    {
      type: 'text',
      text: prompt,
    },
  ],
});

export const createUserMessage = (prompt: string) => ({
  role: 'user' as const,
  parts: [{ type: 'text', text: prompt }],
});

export const createAssistantPlaceholderMessage = () => ({
  role: 'assistant' as const,
  parts: [{ type: 'text', text: 'Thinking...' }],
});

// -------------------
// Page-edit helpers
// -------------------

export type QuizSummaryLite = {
  title: string;
  purpose: string;
  numQuestions: number;
  questions: Array<{ index: number; prompt: string }>;
};

export async function loadQuizSummaryLite(
  ctx: MutationCtx | ActionCtx,
  quizId: Id<'quizzes'>
): Promise<QuizSummaryLite> {
  const summary = await ctx.runQuery(api.quizzes.queries.getQuizSummary, {
    quizId,
  });
  return summary as unknown as QuizSummaryLite;
}

export async function loadBusinessSummary(
  ctx: MutationCtx | ActionCtx,
  businessProfileId: Id<'businessProfiles'>
): Promise<string> {
  const profile: { summary?: string } | null = await ctx.runQuery(
    api.businessProfiles.queries.getBusinessProfileById,
    { businessProfileId }
  );
  return profile?.summary ?? '';
}

export async function loadDraftForContext(
  ctx: MutationCtx | ActionCtx,
  quizId: Id<'quizzes'>
): Promise<{
  draftId: Id<'quizDrafts'>;
  payload: QuizDraftPayload;
  updatedAt: number;
} | null> {
  return await ctx.runQuery(api.quizzes.queries.getDraft, { quizId });
}

export function getQuestionById(
  draft: Awaited<ReturnType<typeof loadDraftForContext>>,
  questionId: string
) {
  const list = Array.isArray(draft?.payload?.Q) ? draft.payload.Q : [];
  return list.find(q => q?.id === questionId) ?? null;
}

export function getWelcomeConfigFromDraft(draft: Awaited<ReturnType<typeof loadDraftForContext>>): {
  title?: string;
  subtitle?: string;
  ctaLabel?: string;
} {
  const welcome = draft?.payload?.C?.welcome;
  if (!welcome) {
    return {};
  }
  return {
    title: typeof welcome.title === 'string' ? welcome.title : undefined,
    subtitle: typeof welcome.subtitle === 'string' ? welcome.subtitle : undefined,
    ctaLabel: typeof welcome.ctaLabel === 'string' ? welcome.ctaLabel : undefined,
  };
}

export type FieldEditQuestionContextLite = {
  prompt?: string;
  hintText?: string;
  optionLabels?: string[];
} | null;

export async function maybeLoadFieldEditQuestionContext(
  ctx: MutationCtx,
  quizId: Id<'quizzes'>,
  target: { kind: 'question' | 'option'; questionId: string }
): Promise<FieldEditQuestionContextLite> {
  const draft = await loadDraftForContext(ctx, quizId);
  const q = getQuestionById(draft, target.questionId);
  if (!q) return null;
  const optionLabels: string[] | undefined =
    (q.type === 'single' || q.type === 'multi') && Array.isArray(q.options)
      ? q.options.map((o: { label: string }) => o?.label ?? '').filter(Boolean)
      : undefined;
  return {
    prompt: q.prompt ?? undefined,
    hintText: q.hintText ?? undefined,
    optionLabels,
  };
}

// -------------------
// Page edit composition helpers
// -------------------

export async function buildQuestionPageContextFromDraft(
  ctx: MutationCtx | ActionCtx,
  quizId: Id<'quizzes'>,
  questionId: string
): Promise<string> {
  const draft = await loadDraftForContext(ctx, quizId);
  const q = getQuestionById(draft, questionId);
  if (!q) return '';
  const options =
    (q.type === 'single' || q.type === 'multi') && Array.isArray(q.options)
      ? q.options.map((o: { label: string }, i: number) => ({
          index: i,
          label: o?.label ?? '',
        }))
      : [];
  return buildQuestionPageContextBlock({
    questionId,
    type: q.type,
    prompt: q.prompt ?? undefined,
    hintText: q.hintText ?? undefined,
    required: !!q.required,
    allowCustomInput: q.allowCustomInput ?? undefined,
    options,
    multi:
      q.type === 'multi'
        ? {
            minSelections: q.validation?.minSelections,
            maxSelections: q.validation?.maxSelections,
          }
        : undefined,
    likert:
      q.type === 'likert'
        ? {
            min: q.validation?.min,
            max: q.validation?.max,
            leftLabel: q.leftLabel,
            rightLabel: q.rightLabel,
          }
        : undefined,
    text:
      q.type === 'text'
        ? {
            minLength: q.validation?.minLength,
            maxLength: q.validation?.maxLength,
          }
        : undefined,
    number:
      q.type === 'number'
        ? {
            minValue: q.validation?.minValue,
            maxValue: q.validation?.maxValue,
            integer: q.validation?.integer,
          }
        : undefined,
  });
}

export async function buildWelcomePageContextFromDraft(
  ctx: MutationCtx | ActionCtx,
  quizId: Id<'quizzes'>
): Promise<string> {
  const draft = await loadDraftForContext(ctx, quizId);
  const welcome = getWelcomeConfigFromDraft(draft);
  return buildWelcomePageContextBlock({
    title: welcome?.title ?? undefined,
    subtitle: welcome?.subtitle ?? undefined,
    ctaLabel: welcome?.ctaLabel ?? undefined,
  });
}

export function selectPageEditUIBlock(kind: 'question' | 'welcome'): string {
  return kind === 'question' ? buildQuestionUIOverviewBlock() : buildWelcomeUIOverviewBlock();
}

export function selectPageEditSystem(kind: 'question' | 'welcome'): string {
  return pageEditSystemPrompt({ scope: kind });
}

export function composePageEditPrompt(params: {
  overviewBlock: string;
  outlineBlock: string;
  uiBlock: string;
  businessBlock?: string;
  pageContextBlock: string;
  instruction: string;
}): string {
  const business = params.businessBlock ?? '';
  return `
${params.overviewBlock}
${params.outlineBlock}
${params.uiBlock}
${business}

${params.pageContextBlock}

<instruction>
${params.instruction}
</instruction>`;
}

// -------------------
// Context invalidation helpers (Task 5)
// -------------------

/**
 * Delimiter tokens for embedding system messages in user messages.
 * These are filtered out on the client side but sent to the LLM.
 */
export const SYSTEM_MESSAGE_START = '<<<SYSTEM_UPDATE>>>';
export const SYSTEM_MESSAGE_END = '<<</SYSTEM_UPDATE>>>';

/**
 * Package a system prompt to be embedded in a user message.
 * This avoids mid-conversation system messages which the AI SDK doesn't recommend.
 * The client should filter out this content when displaying to users.
 *
 * @param systemContent - The system message content to embed
 * @returns The packaged system message with delimiters
 */
export function packageSystemPrompt(systemContent: string): string {
  return `${SYSTEM_MESSAGE_START}\n${systemContent}\n${SYSTEM_MESSAGE_END}`;
}

/**
 * Create a user message with an embedded system prompt.
 * This combines regular user content with a system update in a single message.
 *
 * @param userContent - The regular user message content
 * @param systemContent - The system message to embed
 * @returns A string that contains the combined text
 */
export function createUserMsgStringWithSystemPrompt(params: {
  userContent: string;
  systemContent: string;
}): string {
  const combinedText = `${params.userContent}\n\n${packageSystemPrompt(params.systemContent)}`;

  return combinedText;
}

/**
 * Compute a deterministic hash of a string using Web Crypto API
 * Returns hex-encoded SHA-256 hash
 */
export async function computeHash(input: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(input);
  const hash = await crypto.subtle.digest('SHA-256', data);

  const hashArray = Array.from(new Uint8Array(hash));
  const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');

  return hashHex;
}

/**
 * Check if universal context (business summary, quiz purpose, questions outline) has changed since the last message.
 * If changes exist, returns a new string to be used as the user prompt.
 * If no changes, returns the original user content.
 *
 */
export async function prependSystemMessageToUserMessage(
  ctx: MutationCtx,
  chatId: Id<'quizEditChats'>,
  userContent: string,
  _context: { scope: string }
): Promise<{
  combinedMessage: string;
  newHashes?: {
    businessSummary: string;
    quizPurpose: string;
    questionsOutline: string;
  };
}> {
  // Get current chat record
  const chat = await ctx.db.get(chatId);
  if (!chat) {
    throw new Error('Chat not found');
  }

  // Fetch current context data
  const contextData = await ctx.runQuery(api.quizzes.queries.getQuizSummary, {
    quizId: chat.quizId,
  });

  const quiz = await ctx.db.get(chat.quizId);
  if (!quiz) {
    throw new Error('Quiz not found');
  }

  const businessProfile = await ctx.runQuery(api.businessProfiles.queries.getBusinessProfileById, {
    businessProfileId: quiz.businessProfileId,
  });
  // Build context strings
  const businessSummary = businessProfile?.summary ?? '';
  const quizPurpose = contextData.purpose;
  const questionsOutline = contextData.questions
    .map((q: { index: number; prompt: string }) => `${q.index + 1}. ${q.prompt}`)
    .join('\n');

  // Compute current hashes
  const currentBusinessHash = await computeHash(businessSummary);
  const currentPurposeHash = await computeHash(quizPurpose);
  const currentOutlineHash = await computeHash(questionsOutline);

  // Compare with stored hashes
  const changedFields: string[] = [];

  if (chat.lastBusinessSummaryHash !== currentBusinessHash) {
    changedFields.push('businessSummary');
  }

  if (chat.lastQuizPurposeHash !== currentPurposeHash) {
    changedFields.push('quizPurpose');
  }

  if (chat.lastQuestionsOutlineHash !== currentOutlineHash) {
    changedFields.push('questionsOutline');
  }

  const hasChanges = changedFields.length > 0;
  if (!hasChanges) {
    return { combinedMessage: userContent };
  }

  let systemContent = `Context update: The following has changed: ${changedFields.map(f => f.replace(/([A-Z])/g, ' $1').toLowerCase()).join(', ')}.`;

  if (changedFields.includes('businessSummary')) {
    systemContent += `\n\nUpdated business summary: ${businessSummary}`;
  }

  if (changedFields.includes('quizPurpose')) {
    systemContent += `\n\nUpdated quiz purpose: ${quizPurpose}`;
  }

  if (changedFields.includes('questionsOutline')) {
    systemContent += `\n\nUpdated questions outline:\n${questionsOutline}`;
  }

  // Create user message with embedded system prompt (avoids mid-conversation system messages)
  const contextMessage = createUserMsgStringWithSystemPrompt({
    userContent,
    systemContent,
  });

  return {
    combinedMessage: contextMessage,
    newHashes: {
      businessSummary: currentBusinessHash,
      quizPurpose: currentPurposeHash,
      questionsOutline: currentOutlineHash,
    },
  };
}
