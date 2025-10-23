import type { QuestionDraft } from '@aery/types';
import { describe, expect, test } from 'vitest';
import { generateAnswer, generateAnswers } from './index';

describe('generateAnswer', () => {
  test('generates answer for single question', () => {
    const question: QuestionDraft = {
      id: 'q1',
      type: 'single',
      prompt: 'Pick one',
      required: true,
      allowCustomInput: false,
      options: [
        { id: 'opt1', label: 'Option 1' },
        { id: 'opt2', label: 'Option 2' },
      ],
    };

    const answer = generateAnswer(question);

    expect(answer).not.toBeNull();
  });

  test('generates answer for multi question', () => {
    const question: QuestionDraft = {
      id: 'q1',
      type: 'multi',
      prompt: 'Pick multiple',
      required: true,
      allowCustomInput: false,
      options: [
        { id: 'opt1', label: 'Option 1' },
        { id: 'opt2', label: 'Option 2' },
      ],
      validation: { minSelections: 1 },
    };

    const answer = generateAnswer(question);

    expect(answer).not.toBeNull();
    expect(Array.isArray(answer)).toBe(true);
  });

  test('generates answer for likert question', () => {
    const question: QuestionDraft = {
      id: 'q1',
      type: 'likert',
      prompt: 'Rate this',
      required: true,
      allowCustomInput: false,
      validation: { min: 1, max: 5 },
    };

    const answer = generateAnswer(question);

    expect(answer).not.toBeNull();
    expect(typeof answer).toBe('number');
  });

  test('generates answer for text question', () => {
    const question: QuestionDraft = {
      id: 'q1',
      type: 'text',
      prompt: 'Enter text',
      required: true,
      allowCustomInput: true,
      validation: {},
    };

    const answer = generateAnswer(question);

    expect(answer).not.toBeNull();
    expect(typeof answer).toBe('string');
  });

  test('generates answer for number question', () => {
    const question: QuestionDraft = {
      id: 'q1',
      type: 'number',
      prompt: 'Enter number',
      required: true,
      allowCustomInput: true,
      validation: {},
    };

    const answer = generateAnswer(question);

    expect(answer).not.toBeNull();
    expect(typeof answer).toBe('number');
  });

  test('can return null for optional questions', () => {
    const question: QuestionDraft = {
      id: 'q1',
      type: 'single',
      prompt: 'Pick one',
      required: false,
      allowCustomInput: false,
      options: [
        { id: 'opt1', label: 'Option 1' },
        { id: 'opt2', label: 'Option 2' },
      ],
    };

    let hasNull = false;

    for (let i = 0; i < 100; i++) {
      const answer = generateAnswer(question);
      if (answer === null) {
        hasNull = true;
        break;
      }
    }

    expect(hasNull).toBe(true);
  });
});

describe('generateAnswers', () => {
  test('generates answers for array of questions', () => {
    const questions: QuestionDraft[] = [
      {
        id: 'q1',
        type: 'single',
        prompt: 'Pick one',
        required: true,
        allowCustomInput: false,
        options: [
          { id: 'opt1', label: 'Option 1' },
          { id: 'opt2', label: 'Option 2' },
        ],
      },
      {
        id: 'q2',
        type: 'likert',
        prompt: 'Rate this',
        required: true,
        allowCustomInput: false,
        validation: { min: 1, max: 5 },
      },
      {
        id: 'q3',
        type: 'text',
        prompt: 'Enter text',
        required: true,
        allowCustomInput: true,
        validation: {},
      },
    ];

    const answers = generateAnswers(questions);

    expect(answers).toHaveLength(3);
  });

  test('returns array matching question count', () => {
    const questions: QuestionDraft[] = [
      {
        id: 'q1',
        type: 'number',
        prompt: 'Enter number',
        required: true,
        allowCustomInput: true,
        validation: {},
      },
      {
        id: 'q2',
        type: 'single',
        prompt: 'Pick one',
        required: true,
        allowCustomInput: false,
        options: [{ id: 'opt1', label: 'Option 1' }],
      },
    ];

    const answers = generateAnswers(questions);

    expect(answers).toHaveLength(2);
  });

  test('works with empty array', () => {
    const questions: QuestionDraft[] = [];

    const answers = generateAnswers(questions);

    expect(answers).toEqual([]);
  });

  test('preserves null answers', () => {
    const questions: QuestionDraft[] = [
      {
        id: 'q1',
        type: 'single',
        prompt: 'Pick one',
        required: false,
        allowCustomInput: false,
        options: [
          { id: 'opt1', label: 'Option 1' },
          { id: 'opt2', label: 'Option 2' },
        ],
      },
    ];

    // Run multiple times to eventually hit a null
    let foundNull = false;

    for (let i = 0; i < 100; i++) {
      const answers = generateAnswers(questions);
      if (answers[0] === null) {
        foundNull = true;
        break;
      }
    }

    expect(foundNull).toBe(true);
  });

  test('handles mixed question types', () => {
    const questions: QuestionDraft[] = [
      {
        id: 'q1',
        type: 'single',
        prompt: 'Pick one',
        required: true,
        allowCustomInput: false,
        options: [{ id: 'opt1', label: 'Option 1' }],
      },
      {
        id: 'q2',
        type: 'multi',
        prompt: 'Pick multiple',
        required: true,
        allowCustomInput: false,
        options: [
          { id: 'opt1', label: 'Option 1' },
          { id: 'opt2', label: 'Option 2' },
        ],
        validation: { minSelections: 1 },
      },
      {
        id: 'q3',
        type: 'likert',
        prompt: 'Rate this',
        required: true,
        allowCustomInput: false,
        validation: { min: 1, max: 5 },
      },
      {
        id: 'q4',
        type: 'text',
        prompt: 'Enter text',
        required: true,
        allowCustomInput: true,
        validation: {},
      },
      {
        id: 'q5',
        type: 'number',
        prompt: 'Enter number',
        required: true,
        allowCustomInput: true,
        validation: {},
      },
    ];

    const answers = generateAnswers(questions);

    expect(answers).toHaveLength(5);
    // Verify types match expectations (without being too specific)
    expect(Array.isArray(answers[1])).toBe(true); // multi
    expect(typeof answers[2]).toBe('number'); // likert
    expect(typeof answers[3]).toBe('string'); // text
    expect(typeof answers[4]).toBe('number'); // number
  });
});
