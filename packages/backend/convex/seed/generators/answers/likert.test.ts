import type { QuestionDraft } from '@aery/types';
import { describe, expect, test } from 'vitest';
import { generateLikertAnswer } from './likert';

describe('generateLikertAnswer', () => {
  test('generates valid answer for required question', () => {
    const question: Extract<QuestionDraft, { type: 'likert' }> = {
      id: 'q1',
      type: 'likert',
      prompt: 'Rate this',
      required: true,
      allowCustomInput: false,
      validation: {
        min: 1,
        max: 5,
      },
    };

    const answer = generateLikertAnswer(question);

    expect(answer).not.toBeNull();
    expect(typeof answer).toBe('number');
  });

  test('returns number within validation range', () => {
    const question: Extract<QuestionDraft, { type: 'likert' }> = {
      id: 'q1',
      type: 'likert',
      prompt: 'Rate this',
      required: true,
      allowCustomInput: false,
      validation: {
        min: 1,
        max: 10,
      },
    };

    for (let i = 0; i < 50; i++) {
      const answer = generateLikertAnswer(question);
      if (typeof answer === 'number') {
        expect(answer).toBeGreaterThanOrEqual(1);
        expect(answer).toBeLessThanOrEqual(10);
        expect(Number.isInteger(answer)).toBe(true);
      }
    }
  });

  test('works with 0-10 NPS scale', () => {
    const question: Extract<QuestionDraft, { type: 'likert' }> = {
      id: 'q1',
      type: 'likert',
      prompt: 'How likely to recommend?',
      required: true,
      allowCustomInput: false,
      validation: {
        min: 0,
        max: 10,
      },
    };

    for (let i = 0; i < 50; i++) {
      const answer = generateLikertAnswer(question);
      if (typeof answer === 'number') {
        expect(answer).toBeGreaterThanOrEqual(0);
        expect(answer).toBeLessThanOrEqual(10);
      }
    }
  });

  test('works with 1-7 scale', () => {
    const question: Extract<QuestionDraft, { type: 'likert' }> = {
      id: 'q1',
      type: 'likert',
      prompt: 'Rate this',
      required: true,
      allowCustomInput: false,
      validation: {
        min: 1,
        max: 7,
      },
    };

    for (let i = 0; i < 30; i++) {
      const answer = generateLikertAnswer(question);
      if (typeof answer === 'number') {
        expect(answer).toBeGreaterThanOrEqual(1);
        expect(answer).toBeLessThanOrEqual(7);
      }
    }
  });

  test('can return null for optional questions', () => {
    const question: Extract<QuestionDraft, { type: 'likert' }> = {
      id: 'q1',
      type: 'likert',
      prompt: 'Rate this',
      required: false,
      allowCustomInput: false,
      validation: {
        min: 1,
        max: 5,
      },
    };

    let hasNull = false;
    let hasAnswer = false;

    for (let i = 0; i < 100; i++) {
      const answer = generateLikertAnswer(question);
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
    const question: Extract<QuestionDraft, { type: 'likert' }> = {
      id: 'q1',
      type: 'likert',
      prompt: 'Rate this',
      required: true,
      allowCustomInput: false,
      validation: {
        min: 1,
        max: 5,
      },
    };

    for (let i = 0; i < 50; i++) {
      const answer = generateLikertAnswer(question);
      expect(answer).not.toBeNull();
    }
  });

  test('covers full range over multiple calls', () => {
    const question: Extract<QuestionDraft, { type: 'likert' }> = {
      id: 'q1',
      type: 'likert',
      prompt: 'Rate this',
      required: true,
      allowCustomInput: false,
      validation: {
        min: 1,
        max: 5,
      },
    };

    const values = new Set<number>();

    for (let i = 0; i < 100; i++) {
      const answer = generateLikertAnswer(question);
      if (typeof answer === 'number') {
        values.add(answer);
      }
    }

    // With 100 iterations on a 1-5 scale, should hit multiple values
    expect(values.size).toBeGreaterThan(1);
  });

  test('works with default validation (no explicit min/max)', () => {
    const question: Extract<QuestionDraft, { type: 'likert' }> = {
      id: 'q1',
      type: 'likert',
      prompt: 'Rate this',
      required: true,
      allowCustomInput: false,
      validation: {},
    };

    const answer = generateLikertAnswer(question);

    expect(answer).not.toBeNull();
    if (typeof answer === 'number') {
      // Default is typically 1-5
      expect(answer).toBeGreaterThanOrEqual(1);
      expect(Number.isInteger(answer)).toBe(true);
    }
  });
});
