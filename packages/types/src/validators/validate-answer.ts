import { z } from "zod";
import type { Question } from "../index";

// Runtime answer types, exported via index.ts
export type SingleAnswer = string;
export type MultiAnswer = Array<string>;
export type LikertAnswer = number;
export type ShortTextTextAnswer = string;
export type ShortTextNumberAnswer = number;
export type Answer =
  | SingleAnswer
  | MultiAnswer
  | LikertAnswer
  | ShortTextTextAnswer
  | ShortTextNumberAnswer;

export type AnswerValidation = {
  valid: boolean;
  normalized: Answer | null;
  error?: string;
};

/**
 * Whether a question can be skipped (recorded as null) according to spec.
 * Notes per type:
 * - single: optional only if validation.allowNullIfOptional === true
 * - multi: optional when validation.minSelections === 0
 * - likert, shortText: optional when required === false
 */
export function isQuestionSkippable(q: Question): boolean {
  if (q.type === "single") {
    return !q.required && Boolean(q.validation?.allowNullIfOptional);
  }
  if (q.type === "multi") {
    return !q.required && q.validation.minSelections === 0;
  }
  if (q.type === "likert" || q.type === "shortText") {
    return !q.required;
  }
  return false;
}

export function validateAnswerForQuestion(
  q: Question,
  answer: Answer | null,
): AnswerValidation {
  // Handle skip/null first
  if (answer === null) {
    if (isQuestionSkippable(q)) return { valid: true, normalized: null };
    return {
      valid: false,
      normalized: null,
      error: "This question is required",
    };
  }

  if (q.type === "single") {
    // Treat required when allowNullIfOptional is false even if q.required === false
    const optionIds = new Set(q.options.map((o) => o.id));
    const value: unknown = answer;
    if (typeof value !== "string")
      return { valid: false, normalized: null, error: "Pick one option" };
    if (!optionIds.has(value))
      return {
        valid: false,
        normalized: null,
        error: "Invalid option selected",
      };
    return { valid: true, normalized: value };
  }

  if (q.type === "multi") {
    const optionIds = new Set(q.options.map((o) => o.id));
    const value: unknown = answer;
    if (!Array.isArray(value))
      return {
        valid: false,
        normalized: null,
        error: "Select one or more options",
      };
    // Normalize empty array to null (skip) per UI spec
    if (value.length === 0) {
      if (isQuestionSkippable(q)) return { valid: true, normalized: null };
      return {
        valid: false,
        normalized: null,
        error: `Select at least ${q.validation.minSelections}`,
      };
    }
    for (const v of value) {
      if (typeof v !== "string" || !optionIds.has(v))
        return {
          valid: false,
          normalized: null,
          error: "Invalid option in selection",
        };
    }
    const min = q.validation.minSelections;
    const max = q.validation.maxSelections;
    if (value.length < min)
      return {
        valid: false,
        normalized: null,
        error: `Select at least ${min}`,
      };
    if (value.length > max)
      return {
        valid: false,
        normalized: null,
        error: `Select no more than ${max}`,
      };
    return { valid: true, normalized: value };
  }

  if (q.type === "likert") {
    const value: unknown = answer;
    if (typeof value !== "number" || !Number.isFinite(value))
      return { valid: false, normalized: null, error: "Choose a number" };
    const { min, max } = q.validation;
    if (!Number.isInteger(value))
      return { valid: false, normalized: null, error: "Must be an integer" };
    if (value < min || value > max)
      return {
        valid: false,
        normalized: null,
        error: `Must be between ${min} and ${max}`,
      };
    return { valid: true, normalized: value };
  }

  if (q.type === "shortText") {
    if (q.subtype === "text") {
      const value: unknown = answer;
      if (typeof value !== "string")
        return { valid: false, normalized: null, error: "Enter text" };
      // Normalize empty string to null for optional questions
      if (value.length === 0) {
        if (isQuestionSkippable(q)) return { valid: true, normalized: null };
        return {
          valid: false,
          normalized: null,
          error: "This question is required",
        };
      }
      const { minLength, maxLength, pattern } = q.validation;
      if (minLength !== undefined && value.length < minLength)
        return {
          valid: false,
          normalized: null,
          error: `Must be at least ${minLength} characters`,
        };
      if (maxLength !== undefined && value.length > maxLength)
        return {
          valid: false,
          normalized: null,
          error: `Must be at most ${maxLength} characters`,
        };
      if (pattern) {
        let re: RegExp;
        try {
          re = new RegExp(pattern);
        } catch {
          return { valid: false, normalized: null, error: "Invalid pattern" };
        }
        if (!re.test(value))
          return {
            valid: false,
            normalized: null,
            error: "Does not match required format",
          };
      }
      return { valid: true, normalized: value };
    }

    // subtype === 'number'
    const value: unknown = answer;
    if (typeof value !== "number" || !Number.isFinite(value))
      return { valid: false, normalized: null, error: "Enter a number" };
    const { minValue, maxValue, integer } = q.validation;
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
      return { valid: false, normalized: null, error: "Must be an integer" };
    return { valid: true, normalized: value };
  }

  // Fallback (should never hit with current union)
  return { valid: false, normalized: null, error: "Unsupported question type" };
}

// Simple Zod schema for coercing a number from string input in UI components
export const NumberInputSchema = z.coerce.number();
