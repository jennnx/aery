import { QuestionDraftSchema } from '@aery/types';
import { describe, expect, test } from 'vitest';
import { generateQuestions } from './index';

describe('generateQuestions', () => {
  test('generates correct number of questions', () => {
    const questions = generateQuestions(5);
    expect(questions).toHaveLength(5);
  });

  test('all questions match QuestionDraftSchema', () => {
    const questions = generateQuestions(10);

    for (const question of questions) {
      expect(() => QuestionDraftSchema.parse(question)).not.toThrow();
    }
  });

  test('all questions have sequential IDs', () => {
    const questions = generateQuestions(7);

    for (let i = 0; i < questions.length; i++) {
      expect(questions[i]?.id).toBe(`q${i + 1}`);
    }
  });

  test('all questions have unique IDs', () => {
    const questions = generateQuestions(15);

    const ids = questions.map(q => q.id);
    const uniqueIds = new Set(ids);

    expect(uniqueIds.size).toBe(ids.length);
  });

  test('generates mix of question types', () => {
    const questions = generateQuestions(20);

    const types = questions.map(q => q.type);
    const uniqueTypes = new Set(types);

    // With 20 questions, we should have variety (at least 2 types)
    expect(uniqueTypes.size).toBeGreaterThanOrEqual(2);
  });

  test('all questions have required properties', () => {
    const questions = generateQuestions(5);

    for (const question of questions) {
      expect(question).toHaveProperty('id');
      expect(question).toHaveProperty('type');
      expect(question).toHaveProperty('required');
      expect(typeof question.id).toBe('string');
      expect(['single', 'multi', 'likert', 'text', 'number']).toContain(question.type);
      expect(typeof question.required).toBe('boolean');
    }
  });

  test('works with minimum count (1)', () => {
    const questions = generateQuestions(1);
    expect(questions).toHaveLength(1);
    expect(questions[0]?.id).toBe('q1');
  });

  test('works with larger counts (25)', () => {
    const questions = generateQuestions(25);
    expect(questions).toHaveLength(25);
    expect(questions[24]?.id).toBe('q25');
  });
});
