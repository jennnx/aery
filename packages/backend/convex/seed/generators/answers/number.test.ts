import type { QuestionDraft } from '@aery/types';
import { describe, expect, test } from 'vitest';
import { generateNumberAnswer } from './number';

describe('generateNumberAnswer', () => {
  test('generates valid answer for required question', () => {
    const question: Extract<QuestionDraft, { type: 'number' }> = {
      id: 'q1',
      type: 'number',
      prompt: 'Enter number',
      required: true,
      allowCustomInput: true,
      validation: {},
    };

    const answer = generateNumberAnswer(question);

    expect(answer).not.toBeNull();
    expect(typeof answer).toBe('number');
  });

  test('returns finite number', () => {
    const question: Extract<QuestionDraft, { type: 'number' }> = {
      id: 'q1',
      type: 'number',
      prompt: 'Enter number',
      required: true,
      allowCustomInput: true,
      validation: {},
    };

    const answer = generateNumberAnswer(question);

    if (typeof answer === 'number') {
      expect(Number.isFinite(answer)).toBe(true);
    }
  });

  test('respects minValue validation', () => {
    const question: Extract<QuestionDraft, { type: 'number' }> = {
      id: 'q1',
      type: 'number',
      prompt: 'Enter number',
      required: true,
      allowCustomInput: true,
      validation: {
        minValue: 10,
      },
    };

    for (let i = 0; i < 20; i++) {
      const answer = generateNumberAnswer(question);
      if (typeof answer === 'number') {
        expect(answer).toBeGreaterThanOrEqual(10);
      }
    }
  });

  test('respects maxValue validation', () => {
    const question: Extract<QuestionDraft, { type: 'number' }> = {
      id: 'q1',
      type: 'number',
      prompt: 'Enter number',
      required: true,
      allowCustomInput: true,
      validation: {
        maxValue: 50,
      },
    };

    for (let i = 0; i < 20; i++) {
      const answer = generateNumberAnswer(question);
      if (typeof answer === 'number') {
        expect(answer).toBeLessThanOrEqual(50);
      }
    }
  });

  test('respects both minValue and maxValue', () => {
    const question: Extract<QuestionDraft, { type: 'number' }> = {
      id: 'q1',
      type: 'number',
      prompt: 'Enter number',
      required: true,
      allowCustomInput: true,
      validation: {
        minValue: 10,
        maxValue: 20,
      },
    };

    for (let i = 0; i < 30; i++) {
      const answer = generateNumberAnswer(question);
      if (typeof answer === 'number') {
        expect(answer).toBeGreaterThanOrEqual(10);
        expect(answer).toBeLessThanOrEqual(20);
      }
    }
  });

  test('returns integer when integer flag is true', () => {
    const question: Extract<QuestionDraft, { type: 'number' }> = {
      id: 'q1',
      type: 'number',
      prompt: 'Enter number',
      required: true,
      allowCustomInput: true,
      validation: {
        integer: true,
        minValue: 1,
        maxValue: 100,
      },
    };

    for (let i = 0; i < 30; i++) {
      const answer = generateNumberAnswer(question);
      if (typeof answer === 'number') {
        expect(Number.isInteger(answer)).toBe(true);
      }
    }
  });

  test('can return float when integer flag is false', () => {
    const question: Extract<QuestionDraft, { type: 'number' }> = {
      id: 'q1',
      type: 'number',
      prompt: 'Enter number',
      required: true,
      allowCustomInput: true,
      validation: {
        integer: false,
        minValue: 0,
        maxValue: 100,
      },
    };

    let hasFloat = false;

    for (let i = 0; i < 50; i++) {
      const answer = generateNumberAnswer(question);
      if (typeof answer === 'number' && !Number.isInteger(answer)) {
        hasFloat = true;
        break;
      }
    }

    expect(hasFloat).toBe(true);
  });

  test('can return null for optional questions', () => {
    const question: Extract<QuestionDraft, { type: 'number' }> = {
      id: 'q1',
      type: 'number',
      prompt: 'Enter number',
      required: false,
      allowCustomInput: true,
      validation: {},
    };

    let hasNull = false;
    let hasAnswer = false;

    for (let i = 0; i < 100; i++) {
      const answer = generateNumberAnswer(question);
      if (answer === null) {
        hasNull = true;
      } else {
        hasAnswer = true;
      }
    }

    expect(hasNull).toBe(true);
    expect(hasAnswer).toBe(true);
  });

  test('never returns null for required questions', () => {
    const question: Extract<QuestionDraft, { type: 'number' }> = {
      id: 'q1',
      type: 'number',
      prompt: 'Enter number',
      required: true,
      allowCustomInput: true,
      validation: {},
    };

    for (let i = 0; i < 50; i++) {
      const answer = generateNumberAnswer(question);
      expect(answer).not.toBeNull();
    }
  });

  test('works with no validation constraints', () => {
    const question: Extract<QuestionDraft, { type: 'number' }> = {
      id: 'q1',
      type: 'number',
      prompt: 'Enter number',
      required: true,
      allowCustomInput: true,
      validation: {},
    };

    const answer = generateNumberAnswer(question);

    expect(answer).not.toBeNull();
    expect(typeof answer).toBe('number');
  });

  test('generates varied numbers across multiple calls', () => {
    const question: Extract<QuestionDraft, { type: 'number' }> = {
      id: 'q1',
      type: 'number',
      prompt: 'Enter number',
      required: true,
      allowCustomInput: true,
      validation: {
        minValue: 1,
        maxValue: 100,
      },
    };

    const numbers = new Set<number>();

    for (let i = 0; i < 20; i++) {
      const answer = generateNumberAnswer(question);
      if (typeof answer === 'number') {
        numbers.add(answer);
      }
    }

    // Should generate different numbers
    expect(numbers.size).toBeGreaterThan(1);
  });
});
