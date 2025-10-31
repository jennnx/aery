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

// -------------------
// Quiz formatting helpers
// -------------------

/**
 * Format a single question from the draft payload into human-readable text.
 * Adapted from getQuestion query formatter.
 */
function formatQuestion(question: unknown, index: number): string {
  const q = question as {
    id: string;
    type: string;
    prompt?: string;
    required?: boolean;
    hintText?: string | null;
    options?: Array<{ id: string; label: string }>;
    allowCustomInput?: boolean;
    validation?: {
      minSelections?: number;
      maxSelections?: number;
      min?: number;
      max?: number;
      minLength?: number;
      maxLength?: number;
      minValue?: number;
      maxValue?: number;
      integer?: boolean;
      pattern?: string;
    };
    leftLabel?: string;
    rightLabel?: string;
    placeholder?: string;
    images?: unknown[];
  };

  const lines: string[] = [
    `=== Question ${index + 1} ===`,
    `ID: ${q.id}`,
    `Type: ${q.type}`,
    `Prompt: ${q.prompt || '(untitled)'}`,
    `Required: ${q.required !== false ? 'yes' : 'no'}`,
  ];

  if (q.hintText) {
    lines.push(`Hint: ${q.hintText}`);
  }

  // Type-specific fields
  if (q.type === 'single' || q.type === 'multi') {
    lines.push('');
    lines.push('--- Options ---');
    const options = q.options || [];
    for (let i = 0; i < options.length; i++) {
      const opt = options[i];
      if (opt) {
        lines.push(`  ${i + 1}. ${opt.label} (id: ${opt.id})`);
      }
    }
    lines.push(`Allow Custom Input: ${q.allowCustomInput ? 'yes' : 'no'}`);
  }

  if (q.type === 'multi' && q.validation) {
    lines.push('');
    lines.push('--- Validation ---');
    if (q.validation.minSelections !== undefined) {
      lines.push(`  Min Selections: ${q.validation.minSelections}`);
    }
    if (q.validation.maxSelections !== undefined) {
      lines.push(`  Max Selections: ${q.validation.maxSelections}`);
    }
  }

  if (q.type === 'likert') {
    lines.push('');
    lines.push('--- Likert Scale ---');
    const min = q.validation?.min ?? 1;
    const max = q.validation?.max ?? 5;
    lines.push(`  Range: ${min} to ${max}`);
    if (q.leftLabel) {
      lines.push(`  Left Label: ${q.leftLabel}`);
    }
    if (q.rightLabel) {
      lines.push(`  Right Label: ${q.rightLabel}`);
    }
    lines.push(`Allow Custom Input: ${q.allowCustomInput ? 'yes' : 'no'}`);
  }

  if (q.type === 'text') {
    lines.push('');
    lines.push('--- Text Input ---');
    if (q.placeholder) {
      lines.push(`  Placeholder: ${q.placeholder}`);
    }
    if (q.validation?.minLength !== undefined) {
      lines.push(`  Min Length: ${q.validation.minLength}`);
    }
    if (q.validation?.maxLength !== undefined) {
      lines.push(`  Max Length: ${q.validation.maxLength}`);
    }
    if (q.validation?.pattern) {
      lines.push(`  Pattern: ${q.validation.pattern}`);
    }
  }

  if (q.type === 'number') {
    lines.push('');
    lines.push('--- Number Input ---');
    if (q.placeholder) {
      lines.push(`  Placeholder: ${q.placeholder}`);
    }
    if (q.validation?.minValue !== undefined) {
      lines.push(`  Min Value: ${q.validation.minValue}`);
    }
    if (q.validation?.maxValue !== undefined) {
      lines.push(`  Max Value: ${q.validation.maxValue}`);
    }
    if (q.validation?.integer !== undefined) {
      lines.push(`  Integer Only: ${q.validation.integer ? 'yes' : 'no'}`);
    }
  }

  // Note about images (not yet editable by AI)
  if (q.images && Array.isArray(q.images) && q.images.length > 0) {
    lines.push('');
    lines.push('--- Images ---');
    lines.push(
      `  (${q.images.length} image(s) attached - not yet editable by AI, for reference only)`
    );
  }

  return lines.join('\n');
}

/**
 * Format the entire quiz draft payload into a comprehensive human-readable string.
 * Includes quiz metadata, all questions with full details, welcome screen, results, and config.
 *
 * @param payload - The quiz draft payload
 * @param metadata - Quiz metadata (title, purpose)
 * @returns A formatted string representation of the entire quiz
 */
export function formatEntireQuizDraft(
  payload: QuizDraftPayload,
  metadata: { title: string; purpose: string }
): string {
  const lines: string[] = [
    '=== QUIZ METADATA ===',
    `Title: ${metadata.title}`,
    `Purpose: ${metadata.purpose}`,
    '',
  ];

  // Format all questions
  const questions = payload.Q || [];
  if (questions.length > 0) {
    lines.push('=== QUESTIONS ===');
    lines.push(`Total Questions: ${questions.length}`);
    lines.push('');
    for (let i = 0; i < questions.length; i++) {
      lines.push(formatQuestion(questions[i], i));
      if (i < questions.length - 1) {
        lines.push('');
      }
    }
    lines.push('');
  } else {
    lines.push('=== QUESTIONS ===');
    lines.push('(No questions yet)');
    lines.push('');
  }

  // Format welcome screen config
  const welcome = payload.C?.welcome;
  if (welcome) {
    lines.push('=== WELCOME SCREEN ===');
    if (welcome.enabled !== undefined) {
      lines.push(`Enabled: ${welcome.enabled ? 'yes' : 'no'}`);
    }
    if (welcome.title) {
      lines.push(`Title: ${welcome.title}`);
    }
    if (welcome.subtitle) {
      lines.push(`Subtitle: ${welcome.subtitle}`);
    }
    if (welcome.ctaLabel) {
      lines.push(`CTA Label: ${welcome.ctaLabel}`);
    }
    if (welcome.image) {
      lines.push('');
      lines.push('--- Image ---');
      if ('url' in welcome.image && welcome.image.url) {
        lines.push(`  External URL: ${welcome.image.url}`);
      }
      if ('storageId' in welcome.image && welcome.image.storageId) {
        lines.push(`  Storage ID: ${welcome.image.storageId}`);
      }
      lines.push(`  (Image editing not yet supported by AI)`);
    }
    lines.push('');
  }

  // Format results config
  const results = payload.results;
  if (results) {
    lines.push('=== RESULTS CONFIGURATION ===');
    if (results.prompt) {
      lines.push('Prompt:');
      lines.push(results.prompt);
    } else {
      lines.push('Prompt: (not set)');
    }
    lines.push('');
  }

  // Format lead scoring config (note: lead collection form fields are not in draft payload)
  const leads = payload.C?.leads;
  if (leads?.scoring) {
    lines.push('=== LEAD SCORING ===');
    if (leads.scoring.mode === 'smart') {
      lines.push('Mode: Smart (AI-generated scoring)');
    } else if (leads.scoring.mode === 'custom') {
      lines.push('Mode: Custom');
      if (leads.scoring.prompt) {
        lines.push('Prompt:');
        lines.push(leads.scoring.prompt);
      }
    }
    lines.push('');
  }

  // Format theme/design config
  const theme = payload.C?.theme;
  if (theme) {
    lines.push('=== DESIGN CONFIGURATION ===');
    lines.push(`Primary Color: ${theme.primaryColor}`);
    if (theme.primaryForegroundColor) {
      lines.push(`Primary Foreground: ${theme.primaryForegroundColor}`);
    }
    lines.push(`Text Color: ${theme.textColor}`);
    lines.push(`Background Color: ${theme.backgroundColor}`);
    lines.push(`Font Family: ${theme.fontFamily}`);
    lines.push(`Font Scale: ${theme.fontScale}`);
    lines.push(`Space Scale: ${JSON.stringify(theme.spaceScale)}`);
    lines.push(`Radius: ${theme.radius}`);
    lines.push('');
    lines.push('Note: Design/theme editing by AI is not yet supported');
    lines.push('');
  }

  return lines.join('\n');
}
