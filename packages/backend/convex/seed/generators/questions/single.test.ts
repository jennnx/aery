import { SingleQuestionDraftSchema } from '@aery/types';
import { describe, expect, test } from 'vitest';
import { generateSingleQuestion } from './single';

describe('generateSingleQuestion', () => {
  test('generates valid single-choice question matching schema', () => {
    const question = generateSingleQuestion('q1');

    // Should match Zod schema
    expect(() => SingleQuestionDraftSchema.parse(question)).not.toThrow();
  });

  test('has correct type and id', () => {
    const question = generateSingleQuestion('q1');

    expect(question.type).toBe('single');
    expect(question.id).toBe('q1');
  });

  test('generates realistic prompt', () => {
    const question = generateSingleQuestion('q1');

    expect(question.prompt).toBeDefined();
    if (question.prompt) {
      expect(typeof question.prompt).toBe('string');
      expect(question.prompt.length).toBeGreaterThan(10);
    }
  });

  test('generates 2-5 options', () => {
    const question = generateSingleQuestion('q1');

    expect(question.options).toBeDefined();
    expect(Array.isArray(question.options)).toBe(true);
    expect(question.options.length).toBeGreaterThanOrEqual(2);
    expect(question.options.length).toBeLessThanOrEqual(5);
  });

  test('all options have unique IDs', () => {
    const question = generateSingleQuestion('q1');

    const ids = question.options.map((opt: { id: string; label: string }) => opt.id);
    const uniqueIds = new Set(ids);
    expect(uniqueIds.size).toBe(ids.length);
  });

  test('has required field set', () => {
    const question = generateSingleQuestion('q1');

    expect(typeof question.required).toBe('boolean');
  });

  test('has allowCustomInput field', () => {
    const question = generateSingleQuestion('q1');

    expect(typeof question.allowCustomInput).toBe('boolean');
  });

  test('accepts different IDs', () => {
    const q1 = generateSingleQuestion('custom-id-123');
    expect(q1.id).toBe('custom-id-123');

    const q2 = generateSingleQuestion('q999');
    expect(q2.id).toBe('q999');
  });
});
