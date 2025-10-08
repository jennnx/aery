import { api } from '../../_generated/api';
import type { Id } from '../../_generated/dataModel';
import type { MutationCtx } from '../../_generated/server';

export type QuizEditorContext = {
  businessSummary: string;
  quizSummaryTemplate: string;
};

export async function buildQuizEditorContext(
  ctx: MutationCtx,
  args: { businessProfileId: Id<'businessProfiles'>; quizId: Id<'quizzes'> }
): Promise<QuizEditorContext> {
  const businessProfile = await ctx.runQuery(
    api.businessProfiles.queries.getBusinessProfileById,
    { businessProfileId: args.businessProfileId }
  );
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

export const createSystemMessage = (prompt: string) => {
  return {
    role: 'system' as const,
    parts: [
      {
        type: 'text',
        text: prompt,
      },
    ],
  };
};

export const createUserMessage = (prompt: string) => {
  return {
    role: 'user' as const,
    parts: [{ type: 'text', text: prompt }],
  };
};

export const createAssistantPlaceholderMessage = () => {
  return {
    role: 'assistant' as const,
    parts: [{ type: 'text', text: 'Thinking...' }],
  };
};
