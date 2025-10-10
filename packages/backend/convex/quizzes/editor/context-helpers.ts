/**
 * Context helper functions for AI workbench
 *
 * These helpers build context pieces for injection into LLM prompts
 */

import type { Doc } from '../../_generated/dataModel';
import type { QueryCtx } from '../../_generated/server';
import type { EditorContextPayload } from './types';

export type ContextPiece = {
  label: string;
  content: string;
};

/**
 * Build universal context pieces (business summary, quiz purpose, questions outline)
 * These pieces are included in all scoped contexts
 */
export async function buildUniversalPieces(
  ctx: QueryCtx,
  quiz: Doc<'quizzes'>
): Promise<ContextPiece[]> {
  // 1. Get business profile
  const businessProfile = await ctx.db.get(quiz.businessProfileId);
  const businessSummary = businessProfile?.summary || 'No business summary available';

  // 2. Get quiz draft for questions
  const draft = await ctx.db
    .query('quizDrafts')
    .withIndex('by_quiz', q => q.eq('quizId', quiz._id))
    .unique();

  const questions = draft?.payload?.Q || [];

  // 3. Build questions outline
  const questionLines: string[] = [];
  for (let i = 0; i < questions.length; i++) {
    const q = questions[i];
    questionLines.push(
      `${i + 1}. [${q.type || 'unknown'}] ${q.prompt || '(untitled)'} (id: ${q.id})`
    );
  }
  const questionsOutline = questionLines.join('\n');

  // 4. Return three pieces
  return [
    {
      label: 'business_summary',
      content: businessSummary,
    },
    {
      label: 'quiz_purpose',
      content: quiz.purpose,
    },
    {
      label: 'questions_outline',
      content: questionsOutline,
    },
  ];
}

/**
 * Build scope-specific context piece
 * Returns context for the specific scope (question, welcome, results, leads)
 */
export async function buildScopedContextPiece(
  ctx: QueryCtx,
  quiz: Doc<'quizzes'>,
  context: EditorContextPayload
): Promise<ContextPiece> {
  // Get draft payload
  const draft = await ctx.db
    .query('quizDrafts')
    .withIndex('by_quiz', q => q.eq('quizId', quiz._id))
    .unique();

  if (!draft) {
    throw new Error(`No draft found for quiz ${quiz._id}`);
  }

  const payload = draft.payload;

  // Build context based on scope
  switch (context.scope) {
    case 'question': {
      const questions = payload?.Q || [];
      const question = questions.find((q: { id: string }) => q.id === context.questionId);

      if (!question) {
        throw new Error(`Question ${context.questionId} not found`);
      }

      // Build detailed question context
      const lines: string[] = [
        `ID: ${question.id}`,
        `Type: ${question.type}`,
        `Prompt: ${question.prompt}`,
        `Required: ${question.required ? 'yes' : 'no'}`,
      ];

      if (question.hintText) {
        lines.push(`Hint: ${question.hintText}`);
      }

      if (question.type === 'single' || question.type === 'multi') {
        lines.push('Options:');
        const options = question.options || [];
        for (const opt of options) {
          lines.push(`  - ${opt.label} (id: ${opt.id})`);
        }
      }

      return {
        label: 'question_details',
        content: lines.join('\n'),
      };
    }

    case 'welcome': {
      const welcome = payload?.C?.welcome;
      if (!welcome) {
        throw new Error('No welcome screen configuration found');
      }

      const lines: string[] = [
        `Title: ${welcome.title}`,
        `Subtitle: ${welcome.subtitle || '(none)'}`,
        `CTA Label: ${welcome.ctaLabel}`,
        `Layout: ${welcome.layout}`,
        `Enabled: ${welcome.enabled ? 'yes' : 'no'}`,
      ];

      return {
        label: 'welcome_config',
        content: lines.join('\n'),
      };
    }

    case 'results': {
      const results = payload?.results;
      if (!results) {
        throw new Error('No results configuration found');
      }

      const lines: string[] = [
        `Prompt: ${results.prompt}`,
        `Length: ${results.knobs?.length || 'medium'}`,
        `Tone: ${results.knobs?.tone || 'professional'}`,
      ];

      return {
        label: 'results_config',
        content: lines.join('\n'),
      };
    }

    case 'leads': {
      const lead = payload?.C?.lead;
      if (!lead) {
        return {
          label: 'leads_config',
          content: 'No lead collection configured',
        };
      }

      const lines: string[] = ['Lead collection fields:'];
      if (lead.fields && lead.fields.length > 0) {
        for (const field of lead.fields) {
          lines.push(`  - ${field}`);
        }
      }

      return {
        label: 'leads_config',
        content: lines.join('\n'),
      };
    }

    case 'all':
      throw new Error('buildScopedContextPiece should not be called with scope="all"');
  }
}

/**
 * Package injected context into system prompt format
 * Wraps context in XML tags for clear LLM parsing
 */
export function packageSystemPrompt(injectedContext: string): string {
  return `<system_context>\n${injectedContext}\n</system_context>`;
}
