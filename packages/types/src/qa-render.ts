import type { QuestionRelease } from './questions';
import { MultiAnswerSchema, SingleAnswerSchema } from './questions';

function indexToLetter(index: number): string {
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  if (index < letters.length) return letters[index] ?? String(index + 1);
  return String(index + 1);
}

function truncate(text: string): string {
  const MAX = 1000;
  if (text.length <= MAX) return text;
  return `${text.slice(0, MAX)}…`;
}

export function renderHumanReadableAnswer(answer: unknown, q: QuestionRelease): string {
  try {
    if (answer === null || answer === undefined) return '(skipped)';

    if (q.type === 'single') {
      const parsed = SingleAnswerSchema.safeParse(answer);
      if (!parsed.success) return '(invalid)';
      const single = parsed.data;
      if (single.source === 'custom') return truncate(single.text);
      // source must be 'option' here
      const idx = q.options?.findIndex(o => o.id === single.optionId) ?? -1;
      if (idx >= 0) {
        const letter = indexToLetter(idx);
        const label = q.options ? (q.options[idx]?.label ?? '') : '';
        return label ? `${letter} (${label})` : letter;
      }
      return single.optionId;
    }

    if (q.type === 'multi') {
      const parsed = MultiAnswerSchema.safeParse(answer);
      if (!parsed.success) return '(invalid)';
      const parts: Array<string> = [];
      for (const item of parsed.data) {
        if (item.source === 'custom') {
          parts.push(truncate(item.text));
        } else {
          const idx = q.options?.findIndex(o => o.id === item.optionId) ?? -1;
          if (idx >= 0) {
            const letter = indexToLetter(idx);
            const label = q.options ? (q.options[idx]?.label ?? '') : '';
            parts.push(label ? `${letter} (${label})` : letter);
          } else {
            parts.push(item.optionId);
          }
        }
      }
      return parts.length > 0 ? parts.join(', ') : '(empty)';
    }

    if (q.type === 'likert') {
      return typeof answer === 'number' ? String(answer) : '(invalid)';
    }

    if (q.type === 'text') {
      return typeof answer === 'string' ? truncate(answer) : truncate(String(answer));
    }

    return typeof answer === 'number' ? String(answer) : '(invalid)';
  } catch {
    return '(unable to parse)';
  }
}

export function renderHumanReadableQuestion(q: QuestionRelease, index: number): string {
  const headerIndex = index + 1;
  const parts: string[] = [];
  if (q.type === 'single') {
    parts.push(`Question ${headerIndex} - Multiple Choice (Single Select)`);
    parts.push(`Prompt: "${q.prompt}"`);
    if (q.options && q.options.length > 0) {
      parts.push('Options:');
      for (let oi = 0; oi < q.options.length; oi += 1) {
        const letter = indexToLetter(oi);
        parts.push(`${letter}) ${q.options[oi]?.label ?? ''}`);
      }
    }
  } else if (q.type === 'multi') {
    parts.push(`Question ${headerIndex} - Multiple Choice (Multi Select)`);
    parts.push(`Prompt: "${q.prompt}"`);
    if (q.options && q.options.length > 0) {
      parts.push('Options:');
      for (let oi = 0; oi < q.options.length; oi += 1) {
        const letter = indexToLetter(oi);
        parts.push(`${letter}) ${q.options[oi]?.label ?? ''}`);
      }
    }
  } else if (q.type === 'likert') {
    parts.push(`Question ${headerIndex} - Number Scale (Likert)`);
    parts.push(`Prompt: "${q.prompt}"`);
    const v = q.validation;
    if (v?.min !== undefined && v?.max !== undefined) {
      const left = q.leftLabel ? `; ${q.leftLabel}` : '';
      const right = q.rightLabel ? `; ${q.rightLabel}` : '';
      parts.push(
        `Scale: ${v.min}–${v.max}${left || right ? ` (${q.leftLabel ?? ''} ↔ ${q.rightLabel ?? ''})` : ''}`
      );
    }
  } else if (q.type === 'text') {
    parts.push(`Question ${headerIndex} - Text`);
    parts.push(`Prompt: "${q.prompt}"`);
  } else {
    parts.push(`Question ${headerIndex} - Number`);
    parts.push(`Prompt: "${q.prompt}"`);
  }
  return parts.join('\n');
}

/**
 * Renders a question for RAG queries without including all multiple choice options.
 * This prevents option labels from diluting the search query.
 * Only includes the prompt and question type, not the full option list.
 */
export function renderQuestionForRAG(q: QuestionRelease, index: number): string {
  const headerIndex = index + 1;
  const parts: string[] = [];
  if (q.type === 'single') {
    parts.push(`Question ${headerIndex} - Multiple Choice (Single Select)`);
    parts.push(`Prompt: "${q.prompt}"`);
    // Intentionally omit options list for RAG queries
  } else if (q.type === 'multi') {
    parts.push(`Question ${headerIndex} - Multiple Choice (Multi Select)`);
    parts.push(`Prompt: "${q.prompt}"`);
    // Intentionally omit options list for RAG queries
  } else if (q.type === 'likert') {
    parts.push(`Question ${headerIndex} - Number Scale (Likert)`);
    parts.push(`Prompt: "${q.prompt}"`);
    const v = q.validation;
    if (v?.min !== undefined && v?.max !== undefined) {
      const left = q.leftLabel ? `; ${q.leftLabel}` : '';
      const right = q.rightLabel ? `; ${q.rightLabel}` : '';
      parts.push(
        `Scale: ${v.min}–${v.max}${left || right ? ` (${q.leftLabel ?? ''} ↔ ${q.rightLabel ?? ''})` : ''}`
      );
    }
  } else if (q.type === 'text') {
    parts.push(`Question ${headerIndex} - Text`);
    parts.push(`Prompt: "${q.prompt}"`);
  } else {
    parts.push(`Question ${headerIndex} - Number`);
    parts.push(`Prompt: "${q.prompt}"`);
  }
  return parts.join('\n');
}
