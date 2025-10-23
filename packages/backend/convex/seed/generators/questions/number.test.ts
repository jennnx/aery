import { NumberQuestionDraftSchema } from '@aery/types';
import { describe, expect, test } from 'vitest';
import { generateNumberQuestion } from './number';

describe('generateNumberQuestion', () => {
  test('generates valid number question matching schema', () => {
    const question = generateNumberQuestion('q1');

    // Should match Zod schema
    expect(() => NumberQuestionDraftSchema.parse(question)).not.toThrow();
  });

  test('has correct type and id', () => {
    const question = generateNumberQuestion('q1');

    expect(question.type).toBe('number');
    expect(question.id).toBe('q1');
  });

  test('generates realistic prompt', () => {
    const question = generateNumberQuestion('q1');

    expect(question.prompt).toBeDefined();
    if (question.prompt) {
      expect(typeof question.prompt).toBe('string');
      expect(question.prompt.length).toBeGreaterThan(10);
    }
  });

  test('has allowCustomInput set to true', () => {
    const question = generateNumberQuestion('q1');

    expect(question.allowCustomInput).toBe(true);
  });

  test('has placeholder as optional string', () => {
    const question = generateNumberQuestion('q1');

    if (question.placeholder !== undefined) {
      expect(typeof question.placeholder).toBe('string');
      expect(question.placeholder.length).toBeGreaterThan(0);
    }
  });

  test('has validation object', () => {
    const question = generateNumberQuestion('q1');

    expect(question.validation).toBeDefined();
    expect(typeof question.validation).toBe('object');
  });

  test('validation has reasonable min/maxValue constraints', () => {
    const question = generateNumberQuestion('q1');

    if (question.validation.minValue !== undefined) {
      expect(typeof question.validation.minValue).toBe('number');
    }

    if (question.validation.maxValue !== undefined) {
      expect(typeof question.validation.maxValue).toBe('number');
    }

    // If both exist, max should be >= min
    if (question.validation.minValue !== undefined && question.validation.maxValue !== undefined) {
      expect(question.validation.maxValue).toBeGreaterThanOrEqual(question.validation.minValue);
    }
  });

  test('integer flag is optional boolean', () => {
    const question = generateNumberQuestion('q1');

    if (question.validation.integer !== undefined) {
      expect(typeof question.validation.integer).toBe('boolean');
    }
  });

  test('has required field set', () => {
    const question = generateNumberQuestion('q1');

    expect(typeof question.required).toBe('boolean');
  });

  test('accepts different IDs', () => {
    const q1 = generateNumberQuestion('custom-id-123');
    expect(q1.id).toBe('custom-id-123');

    const q2 = generateNumberQuestion('q999');
    expect(q2.id).toBe('q999');
  });
});
