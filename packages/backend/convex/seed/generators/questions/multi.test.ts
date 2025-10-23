import { MultiQuestionDraftSchema } from '@aery/types';
import { describe, expect, test } from 'vitest';
import { generateMultiQuestion } from './multi';

describe('generateMultiQuestion', () => {
  test('generates valid multi-choice question matching schema', () => {
    const question = generateMultiQuestion('q1');

    // Should match Zod schema
    expect(() => MultiQuestionDraftSchema.parse(question)).not.toThrow();
  });

  test('has correct type and id', () => {
    const question = generateMultiQuestion('q1');

    expect(question.type).toBe('multi');
    expect(question.id).toBe('q1');
  });

  test('generates realistic prompt', () => {
    const question = generateMultiQuestion('q1');

    expect(question.prompt).toBeDefined();
    if (question.prompt) {
      expect(typeof question.prompt).toBe('string');
      expect(question.prompt.length).toBeGreaterThan(10);
    }
  });

  test('generates 2-5 options', () => {
    const question = generateMultiQuestion('q1');

    expect(question.options).toBeDefined();
    expect(Array.isArray(question.options)).toBe(true);
    expect(question.options.length).toBeGreaterThanOrEqual(2);
    expect(question.options.length).toBeLessThanOrEqual(5);
  });

  test('all options have unique IDs', () => {
    const question = generateMultiQuestion('q1');

    const ids = question.options.map((opt: { id: string; label: string }) => opt.id);
    const uniqueIds = new Set(ids);
    expect(uniqueIds.size).toBe(ids.length);
  });

  test('has required field set', () => {
    const question = generateMultiQuestion('q1');

    expect(typeof question.required).toBe('boolean');
  });

  test('has allowCustomInput field', () => {
    const question = generateMultiQuestion('q1');

    expect(typeof question.allowCustomInput).toBe('boolean');
  });

  test('has validation object with minSelections and maxSelections', () => {
    const question = generateMultiQuestion('q1');

    expect(question.validation).toBeDefined();
    expect(typeof question.validation).toBe('object');

    // Both should be numbers or undefined
    if (question.validation.minSelections !== undefined) {
      expect(typeof question.validation.minSelections).toBe('number');
    }
    if (question.validation.maxSelections !== undefined) {
      expect(typeof question.validation.maxSelections).toBe('number');
    }
  });

  test('validation constraints are reasonable', () => {
    const question = generateMultiQuestion('q1');

    const numOptions = question.options.length;

    if (question.validation.minSelections !== undefined) {
      expect(question.validation.minSelections).toBeGreaterThanOrEqual(0);
      expect(question.validation.minSelections).toBeLessThanOrEqual(numOptions);
    }

    if (question.validation.maxSelections !== undefined) {
      expect(question.validation.maxSelections).toBeGreaterThanOrEqual(0);
      expect(question.validation.maxSelections).toBeLessThanOrEqual(numOptions);
    }

    // If both exist, max should be >= min
    if (
      question.validation.minSelections !== undefined &&
      question.validation.maxSelections !== undefined
    ) {
      expect(question.validation.maxSelections).toBeGreaterThanOrEqual(
        question.validation.minSelections
      );
    }
  });

  test('accepts different IDs', () => {
    const q1 = generateMultiQuestion('custom-id-123');
    expect(q1.id).toBe('custom-id-123');

    const q2 = generateMultiQuestion('q999');
    expect(q2.id).toBe('q999');
  });
});
