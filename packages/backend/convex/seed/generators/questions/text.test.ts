import { TextQuestionDraftSchema } from '@aery/types';
import { describe, expect, test } from 'vitest';
import { generateTextQuestion } from './text';

describe('generateTextQuestion', () => {
  test('generates valid text question matching schema', () => {
    const question = generateTextQuestion('q1');

    // Should match Zod schema
    expect(() => TextQuestionDraftSchema.parse(question)).not.toThrow();
  });

  test('has correct type and id', () => {
    const question = generateTextQuestion('q1');

    expect(question.type).toBe('text');
    expect(question.id).toBe('q1');
  });

  test('generates realistic prompt', () => {
    const question = generateTextQuestion('q1');

    expect(question.prompt).toBeDefined();
    if (question.prompt) {
      expect(typeof question.prompt).toBe('string');
      expect(question.prompt.length).toBeGreaterThan(10);
    }
  });

  test('has allowCustomInput set to true', () => {
    const question = generateTextQuestion('q1');

    expect(question.allowCustomInput).toBe(true);
  });

  test('has placeholder as optional string', () => {
    const question = generateTextQuestion('q1');

    if (question.placeholder !== undefined) {
      expect(typeof question.placeholder).toBe('string');
      expect(question.placeholder.length).toBeGreaterThan(0);
    }
  });

  test('has validation object', () => {
    const question = generateTextQuestion('q1');

    expect(question.validation).toBeDefined();
    expect(typeof question.validation).toBe('object');
  });

  test('validation has reasonable min/maxLength constraints', () => {
    const question = generateTextQuestion('q1');

    if (question.validation.minLength !== undefined) {
      expect(typeof question.validation.minLength).toBe('number');
      expect(question.validation.minLength).toBeGreaterThanOrEqual(0);
      expect(Number.isInteger(question.validation.minLength)).toBe(true);
    }

    if (question.validation.maxLength !== undefined) {
      expect(typeof question.validation.maxLength).toBe('number');
      expect(question.validation.maxLength).toBeGreaterThan(0);
      expect(Number.isInteger(question.validation.maxLength)).toBe(true);
    }

    // If both exist, max should be >= min
    if (
      question.validation.minLength !== undefined &&
      question.validation.maxLength !== undefined
    ) {
      expect(question.validation.maxLength).toBeGreaterThanOrEqual(question.validation.minLength);
    }
  });

  test('pattern is valid regex if present', () => {
    const question = generateTextQuestion('q1');

    if (question.validation.pattern !== undefined) {
      expect(typeof question.validation.pattern).toBe('string');

      // Should be compilable as regex
      expect(() => new RegExp(question.validation.pattern ?? '')).not.toThrow();
    }
  });

  test('has required field set', () => {
    const question = generateTextQuestion('q1');

    expect(typeof question.required).toBe('boolean');
  });

  test('accepts different IDs', () => {
    const q1 = generateTextQuestion('custom-id-123');
    expect(q1.id).toBe('custom-id-123');

    const q2 = generateTextQuestion('q999');
    expect(q2.id).toBe('q999');
  });
});
