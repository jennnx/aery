import { LikertQuestionDraftSchema } from '@aery/types';
import { describe, expect, test } from 'vitest';
import { generateLikertQuestion } from './likert';

describe('generateLikertQuestion', () => {
  test('generates valid likert question matching schema', () => {
    const question = generateLikertQuestion('q1');

    // Should match Zod schema
    expect(() => LikertQuestionDraftSchema.parse(question)).not.toThrow();
  });

  test('has correct type and id', () => {
    const question = generateLikertQuestion('q1');

    expect(question.type).toBe('likert');
    expect(question.id).toBe('q1');
  });

  test('generates realistic prompt', () => {
    const question = generateLikertQuestion('q1');

    expect(question.prompt).toBeDefined();
    if (question.prompt) {
      expect(typeof question.prompt).toBe('string');
      expect(question.prompt.length).toBeGreaterThan(10);
    }
  });

  test('has validation with min and max', () => {
    const question = generateLikertQuestion('q1');

    expect(question.validation).toBeDefined();
    expect(typeof question.validation).toBe('object');

    // Should have at least one of min or max
    const hasMin = question.validation.min !== undefined;
    const hasMax = question.validation.max !== undefined;
    expect(hasMin || hasMax).toBe(true);
  });

  test('validation range is reasonable (≤ 11)', () => {
    const question = generateLikertQuestion('q1');

    if (question.validation.min !== undefined && question.validation.max !== undefined) {
      const range = question.validation.max - question.validation.min;
      expect(range).toBeLessThanOrEqual(11);
      expect(range).toBeGreaterThanOrEqual(0);
    }
  });

  test('min and max are non-negative integers', () => {
    const question = generateLikertQuestion('q1');

    if (question.validation.min !== undefined) {
      expect(typeof question.validation.min).toBe('number');
      expect(question.validation.min).toBeGreaterThanOrEqual(0);
      expect(Number.isInteger(question.validation.min)).toBe(true);
    }

    if (question.validation.max !== undefined) {
      expect(typeof question.validation.max).toBe('number');
      expect(question.validation.max).toBeGreaterThanOrEqual(1);
      expect(Number.isInteger(question.validation.max)).toBe(true);
    }
  });

  test('max is greater than or equal to min', () => {
    const question = generateLikertQuestion('q1');

    if (question.validation.min !== undefined && question.validation.max !== undefined) {
      expect(question.validation.max).toBeGreaterThanOrEqual(question.validation.min);
    }
  });

  test('has required field set', () => {
    const question = generateLikertQuestion('q1');

    expect(typeof question.required).toBe('boolean');
  });

  test('has allowCustomInput set to false', () => {
    const question = generateLikertQuestion('q1');

    expect(question.allowCustomInput).toBe(false);
  });

  test('leftLabel and rightLabel are optional strings if present', () => {
    const question = generateLikertQuestion('q1');

    if (question.leftLabel !== undefined) {
      expect(typeof question.leftLabel).toBe('string');
      expect(question.leftLabel.length).toBeGreaterThan(0);
    }

    if (question.rightLabel !== undefined) {
      expect(typeof question.rightLabel).toBe('string');
      expect(question.rightLabel.length).toBeGreaterThan(0);
    }
  });

  test('accepts different IDs', () => {
    const q1 = generateLikertQuestion('custom-id-123');
    expect(q1.id).toBe('custom-id-123');

    const q2 = generateLikertQuestion('q999');
    expect(q2.id).toBe('q999');
  });
});
