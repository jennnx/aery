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

function coerceSingleSource(value: unknown): SingleSourceParsed {
  if (
    value &&
    typeof value === 'object' &&
    'source' in (value as Record<string, unknown>)
  ) {
    const v = value as {
      source: 'option' | 'custom';
      optionId?: string;
      text?: string;
    };
    if (v.source === 'option' && typeof v.optionId === 'string') {
      return { kind: 'option', value: v.optionId };
    }
    if (v.source === 'custom' && typeof v.text === 'string') {
      return { kind: 'custom', value: v.text };
    }
    return { kind: 'invalid' };
  }
  return { kind: 'invalid' };
}

type MultiEntryParsed =
  | { kind: 'invalid' }
  | { kind: 'option'; value: string }
  | { kind: 'custom'; value: string };

function coerceMultiEntry(value: unknown): MultiEntryParsed {
  if (
    value &&
    typeof value === 'object' &&
    'source' in (value as Record<string, unknown>)
  ) {
    const v = value as {
      source: 'option' | 'custom';
      optionId?: string;
      text?: string;
    };
    if (v.source === 'option' && typeof v.optionId === 'string') {
      return { kind: 'option', value: v.optionId };
    }
    if (v.source === 'custom' && typeof v.text === 'string') {
      return { kind: 'custom', value: v.text };
    }
    return { kind: 'invalid' };
  }
  return { kind: 'invalid' };
}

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
    const value: unknown = answer;
    if (!Array.isArray(value))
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
    if (value.length === 0) {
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
    for (const raw of value) {
      const entry = coerceMultiEntry(raw);
      if (entry.kind === 'invalid')
        return {
          valid: false,
          normalized: null,
          error: 'Invalid option in selection',
        };
      if (entry.kind === 'option') {
        const id = ensureOption(optionIds, entry.value);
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
      const s = normalizeCustomText(entry.value);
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
    const value: unknown = answer;
    if (typeof value !== 'number' || !Number.isFinite(value))
      return { valid: false, normalized: null, error: 'Choose a number' };
    const min = Number(q.validation?.min ?? 1);
    const max = Number(q.validation?.max ?? 5);
    if (!Number.isInteger(value))
      return { valid: false, normalized: null, error: 'Must be an integer' };
    if (value < min || value > max)
      return {
        valid: false,
        normalized: null,
        error: `Must be between ${min} and ${max}`,
      };
    return { valid: true, normalized: value };
  }

  if (q.type === 'text') {
    const value: unknown = answer;
    if (typeof value !== 'string')
      return { valid: false, normalized: null, error: 'Enter text' };
    // Normalize empty (or whitespace-only) to null for optional questions
    const s = value.trim();
    if (s.length === 0) {
      if (isQuestionSkippable(q)) return { valid: true, normalized: null };
      return {
        valid: false,
        normalized: null,
        error: 'This question is required',
      };
    }
    const minLength = q.validation?.minLength;
    const maxLength = q.validation?.maxLength;
    const pattern = q.validation?.pattern;
    if (minLength !== undefined && s.length < minLength)
      return {
        valid: false,
        normalized: null,
        error: `Must be at least ${minLength} characters`,
      };
    if (maxLength !== undefined && s.length > maxLength)
      return {
        valid: false,
        normalized: null,
        error: `Must be at most ${maxLength} characters`,
      };
    if (pattern) {
      let re: RegExp;
      try {
        // Anchor to full match to avoid unintended substring matches
        re = new RegExp(`^(?:${pattern})$`);
      } catch {
        return { valid: false, normalized: null, error: 'Invalid pattern' };
      }
      if (!re.test(s))
        return {
          valid: false,
          normalized: null,
          error: 'Does not match required format',
        };
    }
    return { valid: true, normalized: s };
  }

  if (q.type === 'number') {
    const value: unknown = answer;
    if (typeof value !== 'number' || !Number.isFinite(value))
      return { valid: false, normalized: null, error: 'Enter a number' };
    const minValue = q.validation?.minValue;
    const maxValue = q.validation?.maxValue;
    const integer = Boolean(q.validation?.integer);
    if (minValue !== undefined && value < minValue)
      return {
        valid: false,
        normalized: null,
        error: `Must be at least ${minValue}`,
      };
    if (maxValue !== undefined && value > maxValue)
      return {
        valid: false,
        normalized: null,
        error: `Must be at most ${maxValue}`,
      };
    if (integer && !Number.isInteger(value))
      return { valid: false, normalized: null, error: 'Must be an integer' };
    return { valid: true, normalized: value };
  }

  // Fallback (should never hit with current union)
  return { valid: false, normalized: null, error: 'Unsupported question type' };
}

// Simple Zod schema for coercing a number from string input in UI components
export const NumberInputSchema = z.coerce.number();
