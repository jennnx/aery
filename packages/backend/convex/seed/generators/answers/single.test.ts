import type { QuestionDraft } from '@aery/types';
import { describe, expect, test } from 'vitest';
import { generateSingleAnswer } from './single';

describe('generateSingleAnswer', () => {
  test('generates valid answer for required question', () => {
    const question: Extract<QuestionDraft, { type: 'single' }> = {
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

    const answer = generateSingleAnswer(question);

    expect(answer).not.toBeNull();
  });

  test('returns option answer with valid optionId', () => {
    const question: Extract<QuestionDraft, { type: 'single' }> = {
      id: 'q1',
      type: 'single',
      prompt: 'Pick one',
      required: true,
      allowCustomInput: false,
      options: [
        { id: 'opt1', label: 'Option 1' },
        { id: 'opt2', label: 'Option 2' },
        { id: 'opt3', label: 'Option 3' },
      ],
    };

    const answer = generateSingleAnswer(question);

    if (answer && typeof answer === 'object' && 'source' in answer) {
      expect(answer.source).toBe('option');
      if (answer.source === 'option') {
        expect(['opt1', 'opt2', 'opt3']).toContain(answer.optionId);
      }
    }
  });

  test('can return custom answer when allowCustomInput is true', () => {
    const question: Extract<QuestionDraft, { type: 'single' }> = {
      id: 'q1',
      type: 'single',
      prompt: 'Pick one',
      required: true,
      allowCustomInput: true,
      options: [
        { id: 'opt1', label: 'Option 1' },
        { id: 'opt2', label: 'Option 2' },
      ],
    };

    // Run multiple times to hit custom answer (20% probability)
    let hasCustom = false;
    let hasOption = false;

    for (let i = 0; i < 50; i++) {
      const answer = generateSingleAnswer(question);
      if (answer && typeof answer === 'object' && 'source' in answer) {
        if (answer.source === 'custom') {
          hasCustom = true;
          expect(answer.text).toBeDefined();
          expect(typeof answer.text).toBe('string');
          expect(answer.text.length).toBeGreaterThan(0);
        } else if (answer.source === 'option') {
          hasOption = true;
        }
      }
    }

    // With 50 iterations and 20% custom probability, we should hit both types
    expect(hasCustom).toBe(true);
    expect(hasOption).toBe(true);
  });

  test('never returns custom answer when allowCustomInput is false', () => {
    const question: Extract<QuestionDraft, { type: 'single' }> = {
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

    for (let i = 0; i < 20; i++) {
      const answer = generateSingleAnswer(question);
      if (answer && typeof answer === 'object' && 'source' in answer) {
        expect(answer.source).toBe('option');
      }
    }
  });

  test('can return null for optional questions', () => {
    const question: Extract<QuestionDraft, { type: 'single' }> = {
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

    // Run multiple times to hit skip (10% probability)
    let hasNull = false;
    let hasAnswer = false;

    for (let i = 0; i < 100; i++) {
      const answer = generateSingleAnswer(question);
      if (answer === null) {
        hasNull = true;
      } else {
        hasAnswer = true;
      }
    }

    // With 100 iterations and 10% skip probability, we should hit both
    expect(hasNull).toBe(true);
    expect(hasAnswer).toBe(true);
  });

  test('never returns null for required questions', () => {
    const question: Extract<QuestionDraft, { type: 'single' }> = {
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

    for (let i = 0; i < 50; i++) {
      const answer = generateSingleAnswer(question);
      expect(answer).not.toBeNull();
    }
  });

  test('works with single option', () => {
    const question: Extract<QuestionDraft, { type: 'single' }> = {
      id: 'q1',
      type: 'single',
      prompt: 'Pick one',
      required: true,
      allowCustomInput: false,
      options: [{ id: 'opt1', label: 'Only Option' }],
    };

    const answer = generateSingleAnswer(question);

    expect(answer).not.toBeNull();
    if (answer && typeof answer === 'object' && 'source' in answer && answer.source === 'option') {
      expect(answer.optionId).toBe('opt1');
    }
  });

  test('distributes options fairly across multiple calls', () => {
    const question: Extract<QuestionDraft, { type: 'single' }> = {
      id: 'q1',
      type: 'single',
      prompt: 'Pick one',
      required: true,
      allowCustomInput: false,
      options: [
        { id: 'opt1', label: 'Option 1' },
        { id: 'opt2', label: 'Option 2' },
        { id: 'opt3', label: 'Option 3' },
      ],
    };

    const counts: Record<string, number> = { opt1: 0, opt2: 0, opt3: 0 };

    for (let i = 0; i < 100; i++) {
      const answer = generateSingleAnswer(question);
      if (
        answer &&
        typeof answer === 'object' &&
        'source' in answer &&
        answer.source === 'option'
      ) {
        counts[answer.optionId] = (counts[answer.optionId] || 0) + 1;
      }
    }

    // Each option should be selected at least once with 100 iterations
    expect(counts.opt1).toBeGreaterThan(0);
    expect(counts.opt2).toBeGreaterThan(0);
    expect(counts.opt3).toBeGreaterThan(0);
  });
});
