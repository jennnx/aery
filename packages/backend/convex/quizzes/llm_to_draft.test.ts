import type { LLMQuestion } from '@aery/types';
import { describe, expect, it } from 'vitest';
import { convertLLMQuestionsToDraft } from './llm_to_draft';

describe('backend/convex/quizzes/llm-to-draft', () => {
  describe('Happy paths - valid conversions', () => {
    it('converts single question correctly', () => {
      const llmQuestions: LLMQuestion[] = [
        {
          type: 'single',
          prompt: 'What is your favorite color?',
          hintText: 'Pick one that resonates with you',
          required: true,
          options: [{ label: 'Red' }, { label: 'Blue' }, { label: 'Green' }],
          allowCustomInput: false,
        },
      ];

      const result = convertLLMQuestionsToDraft(llmQuestions);
      expect(result.ok).toBe(true);

      if (result.ok) {
        expect(result.questions).toHaveLength(1);
        const q = result.questions[0];
        if (!q) throw new Error('Expected question at index 0');
        expect(q.type).toBe('single');
        expect(q.prompt).toBe('What is your favorite color?');
        expect(q.hintText).toBe('Pick one that resonates with you');
        expect(q.required).toBe(true);

        // Verify placeholder IDs exist (they'll be replaced later)
        expect(q.id).toBe('');

        if (q.type === 'single') {
          expect(q.options).toHaveLength(3);
          expect(q.options[0]?.label).toBe('Red');
          expect(q.options[0]?.id).toBe(''); // Placeholder ID
          expect(q.allowCustomInput).toBe(false);
        }
      }
    });

    it('converts multi question correctly', () => {
      const llmQuestions: LLMQuestion[] = [
        {
          type: 'multi',
          prompt: 'Which features do you need?',
          required: true,
          options: [
            { label: 'Analytics' },
            { label: 'Reporting' },
            { label: 'Integrations' },
            { label: 'API Access' },
          ],
          allowCustomInput: true,
          validation: {
            minSelections: 1,
            maxSelections: 3,
          },
        },
      ];

      const result = convertLLMQuestionsToDraft(llmQuestions);
      expect(result.ok).toBe(true);

      if (result.ok) {
        const q = result.questions[0];
        if (!q) throw new Error('Expected question at index 0');
        expect(q.type).toBe('multi');
        expect(q.prompt).toBe('Which features do you need?');
        expect(q.required).toBe(true);

        if (q.type === 'multi') {
          expect(q.options).toHaveLength(4);
          expect(q.allowCustomInput).toBe(true);
          expect(q.validation).toEqual({
            minSelections: 1,
            maxSelections: 3,
          });
        }
      }
    });

    it('converts likert question correctly', () => {
      const llmQuestions: LLMQuestion[] = [
        {
          type: 'likert',
          prompt: 'How satisfied are you with our service?',
          hintText: 'Rate on a scale',
          required: true,
          leftLabel: 'Not at all',
          rightLabel: 'Extremely satisfied',
          validation: {
            min: 1,
            max: 5,
          },
        },
      ];

      const result = convertLLMQuestionsToDraft(llmQuestions);
      expect(result.ok).toBe(true);

      if (result.ok) {
        const q = result.questions[0];
        if (!q) throw new Error('Expected question at index 0');
        expect(q.type).toBe('likert');

        if (q.type === 'likert') {
          expect(q.leftLabel).toBe('Not at all');
          expect(q.rightLabel).toBe('Extremely satisfied');
          expect(q.validation).toEqual({
            min: 1,
            max: 5,
          });
        }
      }
    });

    it('converts text question correctly', () => {
      const llmQuestions: LLMQuestion[] = [
        {
          type: 'text',
          prompt: 'What are your goals?',
          required: false,
          placeholder: 'Enter your goals here...',
          validation: {
            minLength: 10,
            maxLength: 500,
          },
        },
      ];

      const result = convertLLMQuestionsToDraft(llmQuestions);
      expect(result.ok).toBe(true);

      if (result.ok) {
        const q = result.questions[0];
        if (!q) throw new Error('Expected question at index 0');
        expect(q.type).toBe('text');

        if (q.type === 'text') {
          expect(q.placeholder).toBe('Enter your goals here...');
          expect(q.validation).toEqual({
            minLength: 10,
            maxLength: 500,
          });
        }
      }
    });

    it('converts number question correctly', () => {
      const llmQuestions: LLMQuestion[] = [
        {
          type: 'number',
          prompt: 'How many employees does your company have?',
          required: true,
          placeholder: 'e.g., 50',
          validation: {
            minValue: 1,
            maxValue: 10000,
            integer: true,
          },
        },
      ];

      const result = convertLLMQuestionsToDraft(llmQuestions);
      expect(result.ok).toBe(true);

      if (result.ok) {
        const q = result.questions[0];
        if (!q) throw new Error('Expected question at index 0');
        expect(q.type).toBe('number');

        if (q.type === 'number') {
          expect(q.validation).toEqual({
            minValue: 1,
            maxValue: 10000,
            integer: true,
          });
        }
      }
    });

    it('handles optional fields correctly', () => {
      const llmQuestions: LLMQuestion[] = [
        {
          type: 'single',
          prompt: 'Choose one',
          required: true,
          options: [{ label: 'Option A' }],
          // hintText and allowCustomInput are optional - not provided
        },
        {
          type: 'multi',
          prompt: 'Choose many',
          required: false,
          options: [{ label: 'Option B' }],
          // validation is optional - not provided
        },
      ];

      const result = convertLLMQuestionsToDraft(llmQuestions);
      expect(result.ok).toBe(true);

      if (result.ok) {
        expect(result.questions).toHaveLength(2);
        const q1 = result.questions[0];
        const q2 = result.questions[1];
        if (!q1) throw new Error('Expected question at index 0');
        if (!q2) throw new Error('Expected question at index 1');

        expect(q1.hintText).toBeUndefined();
        if (q1.type === 'single') {
          expect(q1.allowCustomInput).toBe(false); // Default value
        }

        if (q2.type === 'multi') {
          expect(q2.validation).toEqual({}); // Default value
        }
      }
    });

    it('converts multiple questions in batch', () => {
      const llmQuestions: LLMQuestion[] = [
        {
          type: 'single',
          prompt: 'Question 1',
          required: true,
          options: [{ label: 'A' }],
        },
        {
          type: 'text',
          prompt: 'Question 2',
          required: false,
        },
        {
          type: 'number',
          prompt: 'Question 3',
          required: true,
        },
      ];

      const result = convertLLMQuestionsToDraft(llmQuestions);
      expect(result.ok).toBe(true);

      if (result.ok) {
        expect(result.questions).toHaveLength(3);
        const q0 = result.questions[0];
        const q1 = result.questions[1];
        const q2 = result.questions[2];
        if (!q0) throw new Error('Expected question at index 0');
        if (!q1) throw new Error('Expected question at index 1');
        if (!q2) throw new Error('Expected question at index 2');
        expect(q0.type).toBe('single');
        expect(q1.type).toBe('text');
        expect(q2.type).toBe('number');
      }
    });
  });

  describe('Error cases - invalid input', () => {
    it('rejects invalid question type', () => {
      const invalidQuestions = [
        {
          type: 'invalid_type',
          prompt: 'Test',
          required: true,
        },
      ];

      const result = convertLLMQuestionsToDraft(invalidQuestions as unknown as LLMQuestion[]);
      expect(result.ok).toBe(false);

      if (!result.ok) {
        expect(result.errors.length).toBeGreaterThan(0);
        expect(result.errors[0]).toContain('Invalid input');
      }
    });

    it('rejects missing required fields', () => {
      const invalidQuestions = [
        {
          type: 'single',
          // Missing prompt and required
          options: [{ label: 'A' }],
        },
      ];

      const result = convertLLMQuestionsToDraft(invalidQuestions as unknown as LLMQuestion[]);
      expect(result.ok).toBe(false);

      if (!result.ok) {
        expect(result.errors.length).toBeGreaterThan(0);
        expect(result.errors[0]).toContain('Invalid input');
      }
    });

    it('rejects invalid option structure', () => {
      const invalidQuestions = [
        {
          type: 'single',
          prompt: 'Test',
          required: true,
          options: [{ invalid_field: 'test' }], // Missing label
        },
      ];

      const result = convertLLMQuestionsToDraft(invalidQuestions as unknown as LLMQuestion[]);
      expect(result.ok).toBe(false);

      if (!result.ok) {
        expect(result.errors.length).toBeGreaterThan(0);
      }
    });
  });

  describe('Edge cases', () => {
    it('handles empty questions array', () => {
      const result = convertLLMQuestionsToDraft([]);
      expect(result.ok).toBe(true);

      if (result.ok) {
        expect(result.questions).toEqual([]);
      }
    });

    it('handles empty options array for single/multi questions', () => {
      const llmQuestions: LLMQuestion[] = [
        {
          type: 'single',
          prompt: 'Test',
          required: true,
          options: [], // Empty but valid for Draft (will fail Release validation)
        },
      ];

      const result = convertLLMQuestionsToDraft(llmQuestions);
      expect(result.ok).toBe(true);

      if (result.ok) {
        const q = result.questions[0];
        if (!q) throw new Error('Expected question at index 0');
        if (q.type === 'single') {
          expect(q.options).toEqual([]);
        }
      }
    });

    it('handles missing validation object', () => {
      const llmQuestions: LLMQuestion[] = [
        {
          type: 'text',
          prompt: 'Test',
          required: true,
          // validation is optional
        },
      ];

      const result = convertLLMQuestionsToDraft(llmQuestions);
      expect(result.ok).toBe(true);

      if (result.ok) {
        const q = result.questions[0];
        if (!q) throw new Error('Expected question at index 0');
        if (q.type === 'text') {
          expect(q.validation).toEqual({}); // Default value
        }
      }
    });
  });
});
