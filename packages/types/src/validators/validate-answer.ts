import { z } from 'zod';
import type { Question } from '../index';

// Runtime answer types, exported via index.ts
export type SingleAnswer =
  | { source: 'option'; optionId: string }
  | { source: 'custom'; text: string };
export type MultiAnswer = Array<
  { source: 'option'; optionId: string } | { source: 'custom'; text: string }
>;
export type LikertAnswer = number;
export type TextAnswer = string;
export type NumberAnswer = number;
export type Answer =
  | SingleAnswer
  | MultiAnswer
  | LikertAnswer
  | TextAnswer
  | NumberAnswer;

export type AnswerValidation = {
  valid: boolean;
  normalized: Answer | null;
  error?: string;
};

// Helpers
type SingleSourceParsed =
  | { kind: 'invalid' }
  | { kind: 'option'; value: string }
  | { kind: 'custom'; value: string };

// Zod schemas for answer shapes to replace manual shape checks
export const SingleAnswerSchema = z.discriminatedUnion('source', [
  z.object({ source: z.literal('option'), optionId: z.string() }),
  z.object({ source: z.literal('custom'), text: z.string() }),
]);

function coerceSingleSource(value: unknown): SingleSourceParsed {
  const parsed = SingleAnswerSchema.safeParse(value);
  if (!parsed.success) return { kind: 'invalid' };
  const a = parsed.data;
  return a.source === 'option'
    ? { kind: 'option', value: a.optionId }
    : { kind: 'custom', value: a.text };
}

const MultiAnswerEntryZ = SingleAnswerSchema;
export const MultiAnswerSchema = z.array(MultiAnswerEntryZ);

function ensureOption(optionIds: Set<string>, optionId: string): string | null {
  return optionIds.has(optionId) ? optionId : null;
}

function normalizeCustomText(text: unknown): string | null {
  if (typeof text !== 'string') return null;
  const s = text.trim();
  return s.length > 0 ? s : null;
}

/**
 * Whether a question can be skipped (recorded as null) according to spec.
 * Notes per type:
 * - single: optional when required === false
 * - multi: optional when required === false and minSelections === 0
 * - likert, text, number: optional when required === false
 */
export function isQuestionSkippable(q: Question): boolean {
  if (q.type === 'single') {
    return !q.required;
  }
  if (q.type === 'multi') {
    return !q.required && (q.validation?.minSelections ?? 0) === 0;
  }
  if (q.type === 'likert' || q.type === 'text' || q.type === 'number') {
    return !q.required;
  }
  return false;
}

export function validateAnswerForQuestion(
  q: Question,
  answer: Answer | null
): AnswerValidation {
  // Handle skip/null first
  if (answer === null) {
    if (isQuestionSkippable(q)) return { valid: true, normalized: null };
    return {
      valid: false,
      normalized: null,
      error: 'This question is required',
    };
  }

  if (q.type === 'single') {
    const optionIds = new Set(q.options.map(o => o.id));
    const parsed = coerceSingleSource(answer);
    if (parsed.kind === 'invalid')
      return { valid: false, normalized: null, error: 'Pick one option' };
    if (parsed.kind === 'option') {
      const id = ensureOption(optionIds, parsed.value);
      if (!id)
        return {
          valid: false,
          normalized: null,
          error: 'Invalid option selected',
        };
      return { valid: true, normalized: { source: 'option', optionId: id } };
    }
    // custom text
    if (!q.allowCustomInput)
      return {
        valid: false,
        normalized: null,
        error: 'Custom input not allowed',
      };
    const s = normalizeCustomText(parsed.value);
    if (!s) {
      if (isQuestionSkippable(q)) return { valid: true, normalized: null };
      return {
        valid: false,
        normalized: null,
        error: 'This question is required',
      };
    }
    return { valid: true, normalized: { source: 'custom', text: s } };
  }

  if (q.type === 'multi') {
    const optionIds = new Set(q.options.map(o => o.id));
    const parsedArray = MultiAnswerSchema.safeParse(answer);
    if (!parsedArray.success)
      return {
        valid: false,
        normalized: null,
        error: 'Select one or more options',
      };
    // Normalize empty array to null if optional; otherwise enforce minSelections
    const min = Math.max(0, Number(q.validation?.minSelections ?? 0));
    const max = Math.min(
      q.options.length,
      Math.max(min, Number(q.validation?.maxSelections ?? q.options.length))
    );
    if (parsedArray.data.length === 0) {
      if (q.required)
        return {
          valid: false,
          normalized: null,
          error: 'This question is required',
        };
      if (isQuestionSkippable(q)) return { valid: true, normalized: null };
      return {
        valid: false,
        normalized: null,
        error: `Select at least ${min}`,
      };
    }
    const normalizedValues: Array<
      | { source: 'option'; optionId: string }
      | { source: 'custom'; text: string }
    > = [];
    for (const raw of parsedArray.data) {
      if (raw.source === 'option') {
        const id = ensureOption(optionIds, raw.optionId);
        if (!id)
          return {
            valid: false,
            normalized: null,
            error: 'Invalid option in selection',
          };
        normalizedValues.push({ source: 'option', optionId: id });
        continue;
      }
      // custom text
      if (!q.allowCustomInput)
        return {
          valid: false,
          normalized: null,
          error: 'Custom input not allowed',
        };
      const s = normalizeCustomText(raw.text);
      if (!s)
        return {
          valid: false,
          normalized: null,
          error: 'Invalid option in selection',
        };
      normalizedValues.push({ source: 'custom', text: s });
    }
    // Apply defaults when not provided
    if (normalizedValues.length < min)
      return {
        valid: false,
        normalized: null,
        error: `Select at least ${min}`,
      };
    if (normalizedValues.length > max)
      return {
        valid: false,
        normalized: null,
        error: `Select no more than ${max}`,
      };
    return { valid: true, normalized: normalizedValues };
  }

  if (q.type === 'likert') {
    const min = Number(q.validation?.min ?? 1);
    const max = Number(q.validation?.max ?? 5);
    const LikertZ = z.number().finite().min(min).max(max);
    const parsed = LikertZ.safeParse(answer);
    if (!parsed.success)
      return {
        valid: false,
        normalized: null,
        error: `Must be between ${min} and ${max}`,
      };
    return { valid: true, normalized: parsed.data };
  }

  if (q.type === 'text') {
    if (typeof answer !== 'string')
      return { valid: false, normalized: null, error: 'Enter text' };
    // Normalize empty (or whitespace-only) to null for optional questions
    const s = answer.trim();
    if (s.length === 0) {
      if (isQuestionSkippable(q)) return { valid: true, normalized: null };
      return {
        valid: false,
        normalized: null,
        error: 'This question is required',
      };
    }
    let TextZ = z.string();
    const minLength = q.validation?.minLength;
    const maxLength = q.validation?.maxLength;
    const pattern = q.validation?.pattern;
    if (minLength !== undefined) TextZ = TextZ.min(minLength);
    if (maxLength !== undefined) TextZ = TextZ.max(maxLength);
    if (pattern) {
      try {
        const re = new RegExp(`^(?:${pattern})$`);
        TextZ = TextZ.regex(re, 'Does not match required format');
      } catch {
        return { valid: false, normalized: null, error: 'Invalid pattern' };
      }
    }
    const parsed = TextZ.safeParse(s);
    if (!parsed.success) {
      const first = parsed.error.issues[0];
      const msg = first?.message ?? 'Invalid text';
      return { valid: false, normalized: null, error: msg };
    }
    return { valid: true, normalized: parsed.data };
  }

  if (q.type === 'number') {
    const minValue = q.validation?.minValue;
    const maxValue = q.validation?.maxValue;
    const integer = Boolean(q.validation?.integer);
    let NumberZ = z.number().finite();
    if (minValue !== undefined) NumberZ = NumberZ.min(minValue);
    if (maxValue !== undefined) NumberZ = NumberZ.max(maxValue);
    if (integer) NumberZ = NumberZ.int();
    const parsed = NumberZ.safeParse(answer);
    if (!parsed.success)
      return { valid: false, normalized: null, error: 'Enter a number' };
    return { valid: true, normalized: parsed.data };
  }

  // Fallback (should never hit with current union)
  return { valid: false, normalized: null, error: 'Unsupported question type' };
}

// Simple Zod schema for coercing a number from string input in UI components
export const NumberInputSchema = z.coerce.number();
