import type { Question } from '../index';
import type { Answer } from './validate-answer';
import {
  validateAnswerForQuestion,
  SingleAnswerSchema,
  MultiAnswerSchema,
} from './validate-answer';

/**
 * Produces a human-friendly display string for an answer given its question.
 * Uses existing Zod-based normalization to avoid manual shape checks.
 */
export function formatAnswerForDisplay(
  question: Question,
  rawAnswer: Answer | null
): string {
  const { valid, normalized } = validateAnswerForQuestion(question, rawAnswer);

  // Treat invalid or skipped as empty display (caller can decide otherwise)
  if (!valid || normalized === null) return '';

  if (question.type === 'single') {
    const parsed = SingleAnswerSchema.safeParse(normalized);
    if (!parsed.success) return '';
    const n = parsed.data;
    if (n.source === 'option') {
      const opt = question.options.find(
        (o: { id: string; label: string }) => o.id === n.optionId
      );
      return opt ? opt.label : n.optionId;
    }
    return n.text;
  }

  if (question.type === 'multi') {
    const parsed = MultiAnswerSchema.safeParse(normalized);
    if (!parsed.success) return '';
    const labels: Array<string> = [];
    for (const entry of parsed.data) {
      if (entry.source === 'option') {
        const opt = question.options.find(
          (o: { id: string; label: string }) => o.id === entry.optionId
        );
        labels.push(opt ? opt.label : entry.optionId);
      } else {
        labels.push(entry.text);
      }
    }
    return labels.join(', ');
  }

  if (question.type === 'likert') {
    const value = Number(normalized);
    // Optional, defensive check for untyped label maps on likert questions
    const hasLikertLabels = (
      q: unknown
    ): q is { labels: Record<number, string> } => {
      if (typeof q !== 'object' || q === null) return false;
      const rec = q as Record<string, unknown>;
      const labelsUnknown = rec.labels;
      if (typeof labelsUnknown !== 'object' || labelsUnknown === null)
        return false;
      const labelsObj = labelsUnknown as Record<string, unknown>;
      for (const k in labelsObj) {
        if (Object.prototype.hasOwnProperty.call(labelsObj, k)) {
          const v = labelsObj[k];
          if (typeof v !== 'string') return false;
        }
      }
      return true;
    };
    const label = hasLikertLabels(question)
      ? question.labels[value]
      : undefined;
    return label ?? String(normalized);
  }
  if (question.type === 'number') {
    return String(normalized);
  }

  if (question.type === 'text') {
    return String(normalized);
  }

  // Fallback for exhaustive checks
  return String(normalized);
}
