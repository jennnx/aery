'use node';
import { action } from '../_generated/server';
import type { ActionCtx } from '../_generated/server';
import { v } from 'convex/values';
import { ai } from '../lib/ai';
import { generateText } from 'ai';

export const generateQuizResult = action({
  args: {
    resultsString: v.string(),
    quizTitle: v.string(),
    quizPurpose: v.string(),
    questions: v.array(
      v.object({
        id: v.string(),
        type: v.string(),
        prompt: v.string(),
      })
    ),
    answers: v.array(v.any()),
  },
  returns: v.object({ content: v.string() }),
  handler: async (
    ctx: ActionCtx,
    args: {
      resultsString: string;
      quizTitle: string;
      quizPurpose: string;
      questions: Array<{ id: string; type: string; prompt: string }>;
      answers: Array<unknown>;
    }
  ) => {
    const guidelines = [
      "Write a helpful, personalized result derived from the respondent's answers.",
      'Be concise yet rich with value. Avoid fluff and salesy tone.',
      'Structure: short summary, key insights (bulleted), and concrete next steps.',
      "Tone: professional, encouraging, and specific to the respondent's situation.",
      'Format strictly as Markdown suitable for direct rendering. No preface or closing signatures.',
    ].join('\n');

    const contextLines: Array<string> = [];
    contextLines.push(`# Quiz: ${args.quizTitle}`);
    contextLines.push(`Purpose: ${args.quizPurpose}`);
    contextLines.push('');
    contextLines.push('## Questions & Answers');
    for (let i = 0; i < args.questions.length; i += 1) {
      const q = args.questions[i];
      const a = i < args.answers.length ? args.answers[i] : undefined;
      const answerText = stringifyAnswer(a);
      const questionPrompt = q && typeof q.prompt === 'string' ? q.prompt : '';
      contextLines.push(`- Q${i + 1}: ${questionPrompt}`);
      contextLines.push(`  - Answer: ${answerText}`);
    }
    contextLines.push('');

    const prompt = [
      'You are generating the final result for a quiz respondent.',
      '',
      'Follow these best practices:',
      guidelines,
      '',
      'Use the following author-defined result instructions to shape the output:',
      '---',
      args.resultsString,
      '---',
      '',
      'Context for this specific respondent:',
      contextLines.join('\n'),
      '',
      'Output requirements:',
      '- Return only the final Markdown content. No preamble or explanations.',
      '- Keep it self-contained and readable on a single page.',
    ].join('\n');

    const { text } = await generateText({
      model: ai.defaultModel(),
      prompt,
    });

    const content = (text ?? '').trim();
    return { content };
  },
});

function stringifyAnswer(value: unknown): string {
  try {
    if (value === null || value === undefined) return 'Skipped';
    if (
      typeof value === 'string' ||
      typeof value === 'number' ||
      typeof value === 'boolean'
    ) {
      return String(value);
    }
    return JSON.stringify(value);
  } catch {
    return 'Unknown';
  }
}
