import { QuizDraftPayloadSchema } from '@aery/types';
import { describe, expect, test } from 'vitest';
import { generateQuizPayload } from './payload';

describe('generateQuizPayload', () => {
  test('generates valid payload matching QuizDraftPayloadSchema', () => {
    const payload = generateQuizPayload(5);

    // Should match Zod schema
    expect(() => QuizDraftPayloadSchema.parse(payload)).not.toThrow();
  });

  test('has Q, C, and results properties', () => {
    const payload = generateQuizPayload(5);

    expect(payload).toHaveProperty('Q');
    expect(payload).toHaveProperty('C');
    expect(payload).toHaveProperty('results');
  });

  test('Q contains correct number of questions', () => {
    const payload = generateQuizPayload(7);

    expect(payload.Q).toHaveLength(7);
  });

  test('Q contains array of questions', () => {
    const payload = generateQuizPayload(3);

    expect(Array.isArray(payload.Q)).toBe(true);
    for (const question of payload.Q) {
      expect(question).toHaveProperty('id');
      expect(question).toHaveProperty('type');
    }
  });

  test('C contains theme configuration', () => {
    const payload = generateQuizPayload(5);

    expect(payload.C).toHaveProperty('theme');
    expect(payload.C.theme).toHaveProperty('primaryColor');
    expect(payload.C.theme).toHaveProperty('backgroundColor');
  });

  test('results contains outputInstructions and links', () => {
    const payload = generateQuizPayload(5);

    expect(payload.results).toHaveProperty('outputInstructions');
    expect(payload.results).toHaveProperty('links');
    expect(Array.isArray(payload.results.links)).toBe(true);
  });

  test('works with minimum question count (1)', () => {
    const payload = generateQuizPayload(1);

    expect(payload.Q).toHaveLength(1);
    expect(() => QuizDraftPayloadSchema.parse(payload)).not.toThrow();
  });

  test('works with larger question counts (20)', () => {
    const payload = generateQuizPayload(20);

    expect(payload.Q).toHaveLength(20);
    expect(() => QuizDraftPayloadSchema.parse(payload)).not.toThrow();
  });
});
