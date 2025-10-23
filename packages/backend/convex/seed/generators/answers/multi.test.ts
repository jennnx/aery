import type { QuestionDraft } from '@aery/types';
import { describe, expect, test } from 'vitest';
import { generateMultiAnswer } from './multi';

describe('generateMultiAnswer', () => {
  test('generates valid answer for required question', () => {
    const question: Extract<QuestionDraft, { type: 'multi' }> = {
      id: 'q1',
      type: 'multi',
      prompt: 'Pick multiple',
      required: true,
      allowCustomInput: false,
      options: [
        { id: 'opt1', label: 'Option 1' },
        { id: 'opt2', label: 'Option 2' },
        { id: 'opt3', label: 'Option 3' },
      ],
      validation: {
        minSelections: 1,
        maxSelections: 3,
      },
    };

    const answer = generateMultiAnswer(question);

    expect(answer).not.toBeNull();
  });

  test('returns array of option answers', () => {
    const question: Extract<QuestionDraft, { type: 'multi' }> = {
      id: 'q1',
      type: 'multi',
      prompt: 'Pick multiple',
      required: true,
      allowCustomInput: false,
      options: [
        { id: 'opt1', label: 'Option 1' },
        { id: 'opt2', label: 'Option 2' },
        { id: 'opt3', label: 'Option 3' },
      ],
      validation: {
        minSelections: 1,
        maxSelections: 2,
      },
    };

    const answer = generateMultiAnswer(question);

    if (Array.isArray(answer)) {
      expect(answer.length).toBeGreaterThanOrEqual(1);
      expect(answer.length).toBeLessThanOrEqual(2);

      for (const item of answer) {
        if (item.source === 'option') {
          expect(['opt1', 'opt2', 'opt3']).toContain(item.optionId);
        }
      }
    }
  });

  test('respects minSelections constraint', () => {
    const question: Extract<QuestionDraft, { type: 'multi' }> = {
      id: 'q1',
      type: 'multi',
      prompt: 'Pick multiple',
      required: true,
      allowCustomInput: false,
      options: [
        { id: 'opt1', label: 'Option 1' },
        { id: 'opt2', label: 'Option 2' },
        { id: 'opt3', label: 'Option 3' },
        { id: 'opt4', label: 'Option 4' },
      ],
      validation: {
        minSelections: 2,
        maxSelections: 4,
      },
    };

    for (let i = 0; i < 20; i++) {
      const answer = generateMultiAnswer(question);
      if (Array.isArray(answer)) {
        expect(answer.length).toBeGreaterThanOrEqual(2);
      }
    }
  });

  test('respects maxSelections constraint', () => {
    const question: Extract<QuestionDraft, { type: 'multi' }> = {
      id: 'q1',
      type: 'multi',
      prompt: 'Pick multiple',
      required: true,
      allowCustomInput: false,
      options: [
        { id: 'opt1', label: 'Option 1' },
        { id: 'opt2', label: 'Option 2' },
        { id: 'opt3', label: 'Option 3' },
        { id: 'opt4', label: 'Option 4' },
      ],
      validation: {
        minSelections: 1,
        maxSelections: 2,
      },
    };

    for (let i = 0; i < 20; i++) {
      const answer = generateMultiAnswer(question);
      if (Array.isArray(answer)) {
        expect(answer.length).toBeLessThanOrEqual(2);
      }
    }
  });

  test('can return custom answers when allowCustomInput is true', () => {
    const question: Extract<QuestionDraft, { type: 'multi' }> = {
      id: 'q1',
      type: 'multi',
      prompt: 'Pick multiple',
      required: true,
      allowCustomInput: true,
      options: [
        { id: 'opt1', label: 'Option 1' },
        { id: 'opt2', label: 'Option 2' },
        { id: 'opt3', label: 'Option 3' },
      ],
      validation: {
        minSelections: 2,
        maxSelections: 3,
      },
    };

    let hasCustom = false;

    for (let i = 0; i < 50; i++) {
      const answer = generateMultiAnswer(question);
      if (Array.isArray(answer)) {
        for (const item of answer) {
          if (item.source === 'custom') {
            hasCustom = true;
            expect(item.text).toBeDefined();
            expect(typeof item.text).toBe('string');
            expect(item.text.length).toBeGreaterThan(0);
          }
        }
      }
    }

    expect(hasCustom).toBe(true);
  });

  test('never returns custom answers when allowCustomInput is false', () => {
    const question: Extract<QuestionDraft, { type: 'multi' }> = {
      id: 'q1',
      type: 'multi',
      prompt: 'Pick multiple',
      required: true,
      allowCustomInput: false,
      options: [
        { id: 'opt1', label: 'Option 1' },
        { id: 'opt2', label: 'Option 2' },
        { id: 'opt3', label: 'Option 3' },
      ],
      validation: {
        minSelections: 1,
        maxSelections: 3,
      },
    };

    for (let i = 0; i < 30; i++) {
      const answer = generateMultiAnswer(question);
      if (Array.isArray(answer)) {
        for (const item of answer) {
          expect(item.source).toBe('option');
        }
      }
    }
  });

  test('can return null for skippable questions', () => {
    const question: Extract<QuestionDraft, { type: 'multi' }> = {
      id: 'q1',
      type: 'multi',
      prompt: 'Pick multiple',
      required: false,
      allowCustomInput: false,
      options: [
        { id: 'opt1', label: 'Option 1' },
        { id: 'opt2', label: 'Option 2' },
      ],
      validation: {
        minSelections: 0,
        maxSelections: 2,
      },
    };

    let hasNull = false;
    let hasAnswer = false;

    for (let i = 0; i < 100; i++) {
      const answer = generateMultiAnswer(question);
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
    const question: Extract<QuestionDraft, { type: 'multi' }> = {
      id: 'q1',
      type: 'multi',
      prompt: 'Pick multiple',
      required: true,
      allowCustomInput: false,
      options: [
        { id: 'opt1', label: 'Option 1' },
        { id: 'opt2', label: 'Option 2' },
      ],
      validation: {
        minSelections: 1,
        maxSelections: 2,
      },
    };

    for (let i = 0; i < 50; i++) {
      const answer = generateMultiAnswer(question);
      expect(answer).not.toBeNull();
    }
  });

  test('works with default validation (no min/max)', () => {
    const question: Extract<QuestionDraft, { type: 'multi' }> = {
      id: 'q1',
      type: 'multi',
      prompt: 'Pick multiple',
      required: true,
      allowCustomInput: false,
      options: [
        { id: 'opt1', label: 'Option 1' },
        { id: 'opt2', label: 'Option 2' },
        { id: 'opt3', label: 'Option 3' },
      ],
      validation: {},
    };

    const answer = generateMultiAnswer(question);

    expect(answer).not.toBeNull();
    if (Array.isArray(answer)) {
      expect(answer.length).toBeGreaterThan(0);
      expect(answer.length).toBeLessThanOrEqual(3);
    }
  });

  test('generates unique selections (no duplicate option IDs)', () => {
    const question: Extract<QuestionDraft, { type: 'multi' }> = {
      id: 'q1',
      type: 'multi',
      prompt: 'Pick multiple',
      required: true,
      allowCustomInput: false,
      options: [
        { id: 'opt1', label: 'Option 1' },
        { id: 'opt2', label: 'Option 2' },
        { id: 'opt3', label: 'Option 3' },
      ],
      validation: {
        minSelections: 2,
        maxSelections: 3,
      },
    };

    for (let i = 0; i < 20; i++) {
      const answer = generateMultiAnswer(question);
      if (Array.isArray(answer)) {
        const optionIds = answer
          .filter(
            (item): item is { source: 'option'; optionId: string } => item.source === 'option'
          )
          .map(item => item.optionId);
        const uniqueIds = new Set(optionIds);
        expect(uniqueIds.size).toBe(optionIds.length);
      }
    }
  });

  test('handles edge case with minSelections equal to option count', () => {
    const question: Extract<QuestionDraft, { type: 'multi' }> = {
      id: 'q1',
      type: 'multi',
      prompt: 'Pick all',
      required: true,
      allowCustomInput: false,
      options: [
        { id: 'opt1', label: 'Option 1' },
        { id: 'opt2', label: 'Option 2' },
      ],
      validation: {
        minSelections: 2,
        maxSelections: 2,
      },
    };

    const answer = generateMultiAnswer(question);

    expect(answer).not.toBeNull();
    if (Array.isArray(answer)) {
      expect(answer.length).toBe(2);
    }
  });
});
