import type { QuestionDraft } from '@aery/types';
import { describe, expect, test } from 'vitest';
import { generateTextAnswer } from './text';

describe('generateTextAnswer', () => {
  test('generates valid answer for required question', () => {
    const question: Extract<QuestionDraft, { type: 'text' }> = {
      id: 'q1',
      type: 'text',
      prompt: 'Enter text',
      required: true,
      allowCustomInput: true,
      validation: {},
    };

    const answer = generateTextAnswer(question);

    expect(answer).not.toBeNull();
    expect(typeof answer).toBe('string');
  });

  test('returns non-empty string', () => {
    const question: Extract<QuestionDraft, { type: 'text' }> = {
      id: 'q1',
      type: 'text',
      prompt: 'Enter text',
      required: true,
      allowCustomInput: true,
      validation: {},
    };

    const answer = generateTextAnswer(question);

    if (typeof answer === 'string') {
      expect(answer.length).toBeGreaterThan(0);
    }
  });

  test('respects minLength validation', () => {
    const question: Extract<QuestionDraft, { type: 'text' }> = {
      id: 'q1',
      type: 'text',
      prompt: 'Enter text',
      required: true,
      allowCustomInput: true,
      validation: {
        minLength: 50,
      },
    };

    for (let i = 0; i < 20; i++) {
      const answer = generateTextAnswer(question);
      if (typeof answer === 'string') {
        expect(answer.length).toBeGreaterThanOrEqual(50);
      }
    }
  });

  test('respects maxLength validation', () => {
    const question: Extract<QuestionDraft, { type: 'text' }> = {
      id: 'q1',
      type: 'text',
      prompt: 'Enter text',
      required: true,
      allowCustomInput: true,
      validation: {
        maxLength: 20,
      },
    };

    for (let i = 0; i < 20; i++) {
      const answer = generateTextAnswer(question);
      if (typeof answer === 'string') {
        expect(answer.length).toBeLessThanOrEqual(20);
      }
    }
  });

  test('respects both minLength and maxLength', () => {
    const question: Extract<QuestionDraft, { type: 'text' }> = {
      id: 'q1',
      type: 'text',
      prompt: 'Enter text',
      required: true,
      allowCustomInput: true,
      validation: {
        minLength: 10,
        maxLength: 30,
      },
    };

    for (let i = 0; i < 20; i++) {
      const answer = generateTextAnswer(question);
      if (typeof answer === 'string') {
        expect(answer.length).toBeGreaterThanOrEqual(10);
        expect(answer.length).toBeLessThanOrEqual(30);
      }
    }
  });

  test('can return null for optional questions', () => {
    const question: Extract<QuestionDraft, { type: 'text' }> = {
      id: 'q1',
      type: 'text',
      prompt: 'Enter text',
      required: false,
      allowCustomInput: true,
      validation: {},
    };

    let hasNull = false;
    let hasAnswer = false;

    for (let i = 0; i < 100; i++) {
      const answer = generateTextAnswer(question);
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
    const question: Extract<QuestionDraft, { type: 'text' }> = {
      id: 'q1',
      type: 'text',
      prompt: 'Enter text',
      required: true,
      allowCustomInput: true,
      validation: {},
    };

    for (let i = 0; i < 50; i++) {
      const answer = generateTextAnswer(question);
      expect(answer).not.toBeNull();
    }
  });

  test('works with no validation constraints', () => {
    const question: Extract<QuestionDraft, { type: 'text' }> = {
      id: 'q1',
      type: 'text',
      prompt: 'Enter text',
      required: true,
      allowCustomInput: true,
      validation: {},
    };

    const answer = generateTextAnswer(question);

    expect(answer).not.toBeNull();
    expect(typeof answer).toBe('string');
  });

  test('generates varied text across multiple calls', () => {
    const question: Extract<QuestionDraft, { type: 'text' }> = {
      id: 'q1',
      type: 'text',
      prompt: 'Enter text',
      required: true,
      allowCustomInput: true,
      validation: {},
    };

    const answers = new Set<string>();

    for (let i = 0; i < 20; i++) {
      const answer = generateTextAnswer(question);
      if (typeof answer === 'string') {
        answers.add(answer);
      }
    }

    // Should generate different text
    expect(answers.size).toBeGreaterThan(1);
  });
});
