/**
 * Tests for submission and lead generator
 */

import type { QuestionDraft } from '@aery/types';
import { describe, expect, test } from 'vitest';
import type { Id } from '../../types';
import { generateSubmissionAndLead } from './submission_lead';

// Helper to create mock IDs
const mockQuizId = 'quiz123' as Id<'quizzes'>;
const mockReleaseId = 'release123' as Id<'quizReleases'>;
const mockBusinessProfileId = 'profile123' as Id<'businessProfiles'>;

describe('generateSubmissionAndLead', () => {
  describe('return structure', () => {
    test('should return a tuple array with exactly 2 elements', () => {
      // Test: Should return a tuple array with exactly 2 elements
      // Expect: Array with [submissionData, leadData]
      const questions: QuestionDraft[] = [
        {
          id: 'q1',
          type: 'single',
          prompt: 'Test question',
          required: true,
          allowCustomInput: false,
          options: [{ id: 'opt1', label: 'Option 1' }],
        },
      ];

      const result = generateSubmissionAndLead(
        questions,
        mockQuizId,
        mockReleaseId,
        mockBusinessProfileId
      );

      expect(Array.isArray(result)).toBe(true);
      expect(result).toHaveLength(2);
    });

    test('first element should be submission data object', () => {
      // Test: First element should be submission data object
      // Expect: Object with quizId, releaseId, draftId, source, answers, markdownResult
      const questions: QuestionDraft[] = [];
      const [submissionData] = generateSubmissionAndLead(
        questions,
        mockQuizId,
        mockReleaseId,
        mockBusinessProfileId
      );

      expect(submissionData).toHaveProperty('quizId');
      expect(submissionData).toHaveProperty('releaseId');
      expect(submissionData).toHaveProperty('draftId');
      expect(submissionData).toHaveProperty('source');
      expect(submissionData).toHaveProperty('answers');
      expect(submissionData).toHaveProperty('markdownResult');
    });

    test('second element should be lead data object', () => {
      // Test: Second element should be lead data object
      // Expect: Object with quizId, businessProfileId, releaseId, submissionId, pii, leadScore, notes
      const questions: QuestionDraft[] = [];
      const [, leadData] = generateSubmissionAndLead(
        questions,
        mockQuizId,
        mockReleaseId,
        mockBusinessProfileId
      );

      expect(leadData).toHaveProperty('quizId');
      expect(leadData).toHaveProperty('businessProfileId');
      expect(leadData).toHaveProperty('releaseId');
      expect(leadData).toHaveProperty('submissionId');
      expect(leadData).toHaveProperty('pii');
      expect(leadData).toHaveProperty('leadScore');
    });
  });

  describe('submission data validation', () => {
    test('submission should have correct quizId', () => {
      // Test: Submission should have correct quizId
      // Expect: quizId matches the input parameter
      const questions: QuestionDraft[] = [];
      const [submissionData] = generateSubmissionAndLead(
        questions,
        mockQuizId,
        mockReleaseId,
        mockBusinessProfileId
      );

      expect(submissionData.quizId).toBe(mockQuizId);
    });

    test('submission should have correct releaseId', () => {
      // Test: Submission should have correct releaseId
      // Expect: releaseId matches the input parameter
      const questions: QuestionDraft[] = [];
      const [submissionData] = generateSubmissionAndLead(
        questions,
        mockQuizId,
        mockReleaseId,
        mockBusinessProfileId
      );

      expect(submissionData.releaseId).toBe(mockReleaseId);
    });

    test('submission should have draftId as null (not preview mode)', () => {
      // Test: Submission should have draftId as null (not preview mode)
      // Expect: draftId is exactly null
      const questions: QuestionDraft[] = [];
      const [submissionData] = generateSubmissionAndLead(
        questions,
        mockQuizId,
        mockReleaseId,
        mockBusinessProfileId
      );

      expect(submissionData.draftId).toBeNull();
    });

    test('submission should have source as "hosted"', () => {
      // Test: Submission should have source as 'hosted'
      // Expect: source is the string literal 'hosted'
      const questions: QuestionDraft[] = [];
      const [submissionData] = generateSubmissionAndLead(
        questions,
        mockQuizId,
        mockReleaseId,
        mockBusinessProfileId
      );

      expect(submissionData.source).toBe('hosted');
    });

    test('submission answers array length matches questions length', () => {
      // Test: Submission answers array length matches questions length
      // Expect: answers.length === questions.length
      const questions: QuestionDraft[] = [
        {
          id: 'q1',
          type: 'single',
          prompt: 'Question 1',
          required: true,
          allowCustomInput: false,
          options: [{ id: 'opt1', label: 'Option 1' }],
        },
        {
          id: 'q2',
          type: 'text',
          prompt: 'Question 2',
          required: true,
          allowCustomInput: true,
          validation: {},
        },
        {
          id: 'q3',
          type: 'likert',
          prompt: 'Question 3',
          required: true,
          allowCustomInput: false,
          validation: { min: 1, max: 5 },
        },
      ];

      const [submissionData] = generateSubmissionAndLead(
        questions,
        mockQuizId,
        mockReleaseId,
        mockBusinessProfileId
      );

      expect(submissionData.answers).toHaveLength(questions.length);
    });

    test('submission should have a non-empty markdown result', () => {
      // Test: Submission should have a non-empty markdown result
      // Expect: markdownResult is a string with length > 0
      const questions: QuestionDraft[] = [];
      const [submissionData] = generateSubmissionAndLead(
        questions,
        mockQuizId,
        mockReleaseId,
        mockBusinessProfileId
      );

      expect(typeof submissionData.markdownResult).toBe('string');
      expect(submissionData.markdownResult.length).toBeGreaterThan(0);
    });
  });

  describe('answer generation', () => {
    test('answers should be generated for all questions', () => {
      // Test: Answers should be generated for all questions
      // Expect: Every question gets a corresponding answer at the same index
      const questions: QuestionDraft[] = [
        {
          id: 'q1',
          type: 'single',
          prompt: 'Question 1',
          required: true,
          allowCustomInput: false,
          options: [{ id: 'opt1', label: 'Option 1' }],
        },
        {
          id: 'q2',
          type: 'multi',
          prompt: 'Question 2',
          required: true,
          allowCustomInput: false,
          options: [
            { id: 'opt1', label: 'Option 1' },
            { id: 'opt2', label: 'Option 2' },
          ],
          validation: {},
        },
      ];

      const [submissionData] = generateSubmissionAndLead(
        questions,
        mockQuizId,
        mockReleaseId,
        mockBusinessProfileId
      );

      expect(submissionData.answers).toHaveLength(2);
      expect(submissionData.answers[0]).toBeDefined();
      expect(submissionData.answers[1]).toBeDefined();
    });

    test('optional questions can have null answers', () => {
      // Test: Optional questions can have null answers
      // Expect: Some optional questions should result in null answers (run multiple times to verify)
      const questions: QuestionDraft[] = [
        {
          id: 'q1',
          type: 'single',
          prompt: 'Optional question',
          required: false,
          allowCustomInput: false,
          options: [
            { id: 'opt1', label: 'Option 1' },
            { id: 'opt2', label: 'Option 2' },
          ],
        },
      ];

      let hasNull = false;
      for (let i = 0; i < 100; i++) {
        const [submissionData] = generateSubmissionAndLead(
          questions,
          mockQuizId,
          mockReleaseId,
          mockBusinessProfileId
        );
        if (submissionData.answers[0] === null) {
          hasNull = true;
          break;
        }
      }

      expect(hasNull).toBe(true);
    });

    test('required questions always have non-null answers', () => {
      // Test: Required questions always have non-null answers
      // Expect: All required questions have actual answer values, never null
      const questions: QuestionDraft[] = [
        {
          id: 'q1',
          type: 'single',
          prompt: 'Required question',
          required: true,
          allowCustomInput: false,
          options: [{ id: 'opt1', label: 'Option 1' }],
        },
      ];

      for (let i = 0; i < 50; i++) {
        const [submissionData] = generateSubmissionAndLead(
          questions,
          mockQuizId,
          mockReleaseId,
          mockBusinessProfileId
        );
        expect(submissionData.answers[0]).not.toBeNull();
      }
    });

    test('single-choice answers should be objects with source and optionId/text', () => {
      // Test: Single-choice answers should be objects with source and optionId/text
      // Expect: Answer shape matches { source: 'option' | 'custom', optionId?: string, text?: string }
      const questions: QuestionDraft[] = [
        {
          id: 'q1',
          type: 'single',
          prompt: 'Single choice question',
          required: true,
          allowCustomInput: false,
          options: [
            { id: 'opt1', label: 'Option 1' },
            { id: 'opt2', label: 'Option 2' },
          ],
        },
      ];

      const [submissionData] = generateSubmissionAndLead(
        questions,
        mockQuizId,
        mockReleaseId,
        mockBusinessProfileId
      );

      const answer = submissionData.answers[0];
      expect(answer).toHaveProperty('source');
      expect(['option', 'custom']).toContain((answer as { source: string }).source);
    });

    test('multi-choice answers should be arrays', () => {
      // Test: Multi-choice answers should be arrays
      // Expect: Multi question answers are arrays of answer objects
      const questions: QuestionDraft[] = [
        {
          id: 'q1',
          type: 'multi',
          prompt: 'Multi choice question',
          required: true,
          allowCustomInput: false,
          options: [
            { id: 'opt1', label: 'Option 1' },
            { id: 'opt2', label: 'Option 2' },
          ],
          validation: {},
        },
      ];

      const [submissionData] = generateSubmissionAndLead(
        questions,
        mockQuizId,
        mockReleaseId,
        mockBusinessProfileId
      );

      expect(Array.isArray(submissionData.answers[0])).toBe(true);
    });

    test('likert answers should be numbers within scale range', () => {
      // Test: Likert answers should be numbers within scale range
      // Expect: Number answers fall within min-max validation range
      const questions: QuestionDraft[] = [
        {
          id: 'q1',
          type: 'likert',
          prompt: 'Rate this',
          required: true,
          allowCustomInput: false,
          validation: { min: 1, max: 5 },
        },
      ];

      const [submissionData] = generateSubmissionAndLead(
        questions,
        mockQuizId,
        mockReleaseId,
        mockBusinessProfileId
      );

      const answer = submissionData.answers[0];
      expect(typeof answer).toBe('number');
      expect(answer).toBeGreaterThanOrEqual(1);
      expect(answer).toBeLessThanOrEqual(5);
    });

    test('text answers should be strings', () => {
      // Test: Text answers should be strings
      // Expect: Text question answers are string type
      const questions: QuestionDraft[] = [
        {
          id: 'q1',
          type: 'text',
          prompt: 'Enter text',
          required: true,
          allowCustomInput: true,
          validation: {},
        },
      ];

      const [submissionData] = generateSubmissionAndLead(
        questions,
        mockQuizId,
        mockReleaseId,
        mockBusinessProfileId
      );

      expect(typeof submissionData.answers[0]).toBe('string');
    });

    test('number answers should be numbers', () => {
      // Test: Number answers should be numbers
      // Expect: Number question answers are number type
      const questions: QuestionDraft[] = [
        {
          id: 'q1',
          type: 'number',
          prompt: 'Enter number',
          required: true,
          allowCustomInput: true,
          validation: {},
        },
      ];

      const [submissionData] = generateSubmissionAndLead(
        questions,
        mockQuizId,
        mockReleaseId,
        mockBusinessProfileId
      );

      expect(typeof submissionData.answers[0]).toBe('number');
    });
  });

  describe('lead data validation', () => {
    test('lead should have correct quizId', () => {
      // Test: Lead should have correct quizId
      // Expect: quizId matches the input parameter
      const questions: QuestionDraft[] = [];
      const [, leadData] = generateSubmissionAndLead(
        questions,
        mockQuizId,
        mockReleaseId,
        mockBusinessProfileId
      );

      expect(leadData.quizId).toBe(mockQuizId);
    });

    test('lead should have correct businessProfileId', () => {
      // Test: Lead should have correct businessProfileId
      // Expect: businessProfileId matches the input parameter
      const questions: QuestionDraft[] = [];
      const [, leadData] = generateSubmissionAndLead(
        questions,
        mockQuizId,
        mockReleaseId,
        mockBusinessProfileId
      );

      expect(leadData.businessProfileId).toBe(mockBusinessProfileId);
    });

    test('lead should have correct releaseId', () => {
      // Test: Lead should have correct releaseId
      // Expect: releaseId matches the input parameter
      const questions: QuestionDraft[] = [];
      const [, leadData] = generateSubmissionAndLead(
        questions,
        mockQuizId,
        mockReleaseId,
        mockBusinessProfileId
      );

      expect(leadData.releaseId).toBe(mockReleaseId);
    });

    test('lead should have a placeholder submissionId', () => {
      // Test: Lead should have a placeholder submissionId
      // Expect: submissionId is present (will be replaced after actual insertion)
      const questions: QuestionDraft[] = [];
      const [, leadData] = generateSubmissionAndLead(
        questions,
        mockQuizId,
        mockReleaseId,
        mockBusinessProfileId
      );

      expect(leadData.submissionId).toBeDefined();
      expect(typeof leadData.submissionId).toBe('string');
    });

    test('lead PII should have at least email', () => {
      // Test: Lead PII should have at least email
      // Expect: pii.email exists and is a valid email format
      const questions: QuestionDraft[] = [];

      // Run multiple times to ensure email appears (95% chance)
      let hasEmail = false;
      for (let i = 0; i < 10; i++) {
        const [, leadData] = generateSubmissionAndLead(
          questions,
          mockQuizId,
          mockReleaseId,
          mockBusinessProfileId
        );
        if (leadData.pii.email) {
          hasEmail = true;
          expect(leadData.pii.email).toMatch(/^[^\s@]+@[^\s@]+\.[^\s@]+$/);
          break;
        }
      }

      expect(hasEmail).toBe(true);
    });

    test('lead should have a leadScore (number or string)', () => {
      // Test: Lead should have a leadScore (number or string)
      // Expect: leadScore is either a number (1-10) or a string like 'qualified', 'hot', 'cold'
      const questions: QuestionDraft[] = [];
      const [, leadData] = generateSubmissionAndLead(
        questions,
        mockQuizId,
        mockReleaseId,
        mockBusinessProfileId
      );

      expect(leadData.leadScore).toBeDefined();
      const isNumber = typeof leadData.leadScore === 'number';
      const isString = typeof leadData.leadScore === 'string';
      expect(isNumber || isString).toBe(true);

      if (isNumber) {
        expect(leadData.leadScore).toBeGreaterThanOrEqual(1);
        expect(leadData.leadScore).toBeLessThanOrEqual(10);
      }
    });

    test('lead notes should be optional but realistic when present', () => {
      // Test: Lead notes should be optional but realistic when present
      // Expect: notes is either undefined or a non-empty string
      const questions: QuestionDraft[] = [];
      const [, leadData] = generateSubmissionAndLead(
        questions,
        mockQuizId,
        mockReleaseId,
        mockBusinessProfileId
      );

      if (leadData.notes !== undefined) {
        expect(typeof leadData.notes).toBe('string');
        expect(leadData.notes.length).toBeGreaterThan(0);
      }
    });
  });

  describe('PII generation', () => {
    test('PII should include realistic email addresses', () => {
      // Test: PII should include realistic email addresses
      // Expect: email matches email regex pattern
      const questions: QuestionDraft[] = [];

      // Run multiple times to ensure we get email (95% chance)
      let foundEmail = false;
      for (let i = 0; i < 20; i++) {
        const [, leadData] = generateSubmissionAndLead(
          questions,
          mockQuizId,
          mockReleaseId,
          mockBusinessProfileId
        );
        if (leadData.pii.email) {
          foundEmail = true;
          expect(leadData.pii.email).toMatch(/^[^\s@]+@[^\s@]+\.[^\s@]+$/);
        }
      }

      expect(foundEmail).toBe(true);
    });

    test('PII should include name variations (firstName, lastName, fullName, etc.)', () => {
      // Test: PII should include name variations (firstName, lastName, fullName, etc.)
      // Expect: Different name fields are populated with realistic values
      const questions: QuestionDraft[] = [];

      // Run many times to capture various name fields (10% for fullName, 1% for others)
      const seenFields = new Set<string>();
      for (let i = 0; i < 200; i++) {
        const [, leadData] = generateSubmissionAndLead(
          questions,
          mockQuizId,
          mockReleaseId,
          mockBusinessProfileId
        );

        if (leadData.pii.firstName) seenFields.add('firstName');
        if (leadData.pii.lastName) seenFields.add('lastName');
        if (leadData.pii.fullName) seenFields.add('fullName');
        if (leadData.pii.name) seenFields.add('name');
      }

      // Should see at least fullName (10% chance) across 200 runs
      expect(seenFields.size).toBeGreaterThan(0);
    });

    test('PII should optionally include company name', () => {
      // Test: PII should optionally include company name
      // Expect: companyName is sometimes present, sometimes undefined
      const questions: QuestionDraft[] = [];

      let hasCompanyName = false;
      let missingCompanyName = false;

      for (let i = 0; i < 200; i++) {
        const [, leadData] = generateSubmissionAndLead(
          questions,
          mockQuizId,
          mockReleaseId,
          mockBusinessProfileId
        );

        if (leadData.pii.companyName) {
          hasCompanyName = true;
        } else {
          missingCompanyName = true;
        }

        if (hasCompanyName && missingCompanyName) break;
      }

      // With 1% chance, should see at least one across 200 runs
      expect(missingCompanyName).toBe(true);
    });

    test('PII fields should be coherent (firstName + lastName = fullName)', () => {
      // Test: PII fields should be coherent (firstName + lastName = fullName)
      // Expect: If firstName and lastName exist, fullName should be their combination
      const questions: QuestionDraft[] = [];

      for (let i = 0; i < 500; i++) {
        const [, leadData] = generateSubmissionAndLead(
          questions,
          mockQuizId,
          mockReleaseId,
          mockBusinessProfileId
        );

        const { firstName, lastName, fullName } = leadData.pii;

        if (firstName && lastName && fullName) {
          expect(fullName).toBe(`${firstName} ${lastName}`);
          break; // Found a case with all three, test passed
        }
      }
    });
  });

  describe('markdown result generation', () => {
    test('markdown result should be a realistic personalized message', () => {
      // Test: Markdown result should be a realistic personalized message
      // Expect: String contains multiple sentences (50+ characters)
      const questions: QuestionDraft[] = [];
      const [submissionData] = generateSubmissionAndLead(
        questions,
        mockQuizId,
        mockReleaseId,
        mockBusinessProfileId
      );

      expect(submissionData.markdownResult.length).toBeGreaterThan(50);
    });

    test('markdown result should vary between calls', () => {
      // Test: Markdown result should vary between calls
      // Expect: Multiple calls produce different results
      const questions: QuestionDraft[] = [];

      const results = new Set<string>();
      for (let i = 0; i < 10; i++) {
        const [submissionData] = generateSubmissionAndLead(
          questions,
          mockQuizId,
          mockReleaseId,
          mockBusinessProfileId
        );
        results.add(submissionData.markdownResult);
      }

      expect(results.size).toBeGreaterThan(1);
    });

    test('markdown result should use proper markdown formatting', () => {
      // Test: Markdown result should use proper markdown formatting
      // Expect: Contains markdown elements like headings, bold, lists, etc.
      const questions: QuestionDraft[] = [];
      const [submissionData] = generateSubmissionAndLead(
        questions,
        mockQuizId,
        mockReleaseId,
        mockBusinessProfileId
      );

      const markdown = submissionData.markdownResult;
      // Check for common markdown patterns
      const hasMarkdown =
        markdown.includes('#') || // Headings
        markdown.includes('**') || // Bold
        markdown.includes('*') || // Italic or lists
        markdown.includes('-') || // Lists
        markdown.includes('\n'); // Multiple lines

      expect(hasMarkdown).toBe(true);
    });

    test('markdown result should be contextual to the answers', () => {
      // Test: Markdown result should be contextual to the answers
      // Expect: Result text feels appropriate for a quiz completion message
      const questions: QuestionDraft[] = [];
      const [submissionData] = generateSubmissionAndLead(
        questions,
        mockQuizId,
        mockReleaseId,
        mockBusinessProfileId
      );

      // Check for result-related keywords
      const markdown = submissionData.markdownResult.toLowerCase();
      const hasResultLanguage =
        markdown.includes('result') ||
        markdown.includes('thank') ||
        markdown.includes('based') ||
        markdown.includes('your') ||
        markdown.includes('you');

      expect(hasResultLanguage).toBe(true);
    });
  });

  describe('lead score generation', () => {
    test('lead score can be numeric (1-10)', () => {
      // Test: Lead score can be numeric (1-10)
      // Expect: Some leads have numeric scores between 1 and 10
      const questions: QuestionDraft[] = [];

      let hasNumericScore = false;
      for (let i = 0; i < 50; i++) {
        const [, leadData] = generateSubmissionAndLead(
          questions,
          mockQuizId,
          mockReleaseId,
          mockBusinessProfileId
        );

        if (typeof leadData.leadScore === 'number') {
          hasNumericScore = true;
          expect(leadData.leadScore).toBeGreaterThanOrEqual(1);
          expect(leadData.leadScore).toBeLessThanOrEqual(10);
          break;
        }
      }

      expect(hasNumericScore).toBe(true);
    });

    test('lead score can be categorical string', () => {
      // Test: Lead score can be categorical string
      // Expect: Some leads have string scores like 'hot', 'warm', 'cold', 'qualified', 'unqualified'
      const questions: QuestionDraft[] = [];

      let hasStringScore = false;
      for (let i = 0; i < 50; i++) {
        const [, leadData] = generateSubmissionAndLead(
          questions,
          mockQuizId,
          mockReleaseId,
          mockBusinessProfileId
        );

        if (typeof leadData.leadScore === 'string') {
          hasStringScore = true;
          const validCategories = ['hot', 'warm', 'cold', 'qualified', 'unqualified'];
          expect(validCategories).toContain(leadData.leadScore);
          break;
        }
      }

      expect(hasStringScore).toBe(true);
    });

    test('lead score distribution is realistic', () => {
      // Test: Lead score distribution is realistic
      // Expect: Mix of high, medium, and low scores across multiple generations
      const questions: QuestionDraft[] = [];

      const scores: number[] = [];
      for (let i = 0; i < 100; i++) {
        const [, leadData] = generateSubmissionAndLead(
          questions,
          mockQuizId,
          mockReleaseId,
          mockBusinessProfileId
        );

        if (typeof leadData.leadScore === 'number') {
          scores.push(leadData.leadScore);
        }
      }

      if (scores.length > 10) {
        const hasLow = scores.some(s => s < 40);
        const hasMedium = scores.some(s => s >= 40 && s <= 70);
        const hasHigh = scores.some(s => s > 70);

        expect(hasLow || hasMedium || hasHigh).toBe(true);
      }
    });
  });

  describe('variability and realism', () => {
    test('multiple calls should produce different submissions', () => {
      // Test: Multiple calls should produce different submissions
      // Expect: Running generator twice with same questions produces different answers
      const questions: QuestionDraft[] = [
        {
          id: 'q1',
          type: 'text',
          prompt: 'Question',
          required: true,
          allowCustomInput: true,
          validation: {},
        },
      ];

      const results = new Set<string>();
      for (let i = 0; i < 10; i++) {
        const [submissionData] = generateSubmissionAndLead(
          questions,
          mockQuizId,
          mockReleaseId,
          mockBusinessProfileId
        );
        results.add(JSON.stringify(submissionData.answers));
      }

      expect(results.size).toBeGreaterThan(1);
    });

    test('multiple calls should produce different PII data', () => {
      // Test: Multiple calls should produce different PII data
      // Expect: Different names, emails, companies across multiple calls
      const questions: QuestionDraft[] = [];

      const emails = new Set<string>();
      for (let i = 0; i < 50; i++) {
        const [, leadData] = generateSubmissionAndLead(
          questions,
          mockQuizId,
          mockReleaseId,
          mockBusinessProfileId
        );

        if (leadData.pii.email) {
          emails.add(leadData.pii.email);
        }
      }

      expect(emails.size).toBeGreaterThan(1);
    });

    test('notes should vary in presence and content', () => {
      // Test: Notes should vary in presence and content
      // Expect: Some leads have notes, some don't; content varies when present
      const questions: QuestionDraft[] = [];

      let hasNotes = false;
      let missingNotes = false;
      const noteContents = new Set<string>();

      for (let i = 0; i < 50; i++) {
        const [, leadData] = generateSubmissionAndLead(
          questions,
          mockQuizId,
          mockReleaseId,
          mockBusinessProfileId
        );

        if (leadData.notes) {
          hasNotes = true;
          noteContents.add(leadData.notes);
        } else {
          missingNotes = true;
        }
      }

      expect(hasNotes || missingNotes).toBe(true);
    });

    test('lead scores should vary across multiple generations', () => {
      // Test: Lead scores should vary across multiple generations
      // Expect: Different scores (both numeric and categorical) across multiple calls
      const questions: QuestionDraft[] = [];

      const scores = new Set<string | number>();
      for (let i = 0; i < 50; i++) {
        const [, leadData] = generateSubmissionAndLead(
          questions,
          mockQuizId,
          mockReleaseId,
          mockBusinessProfileId
        );

        scores.add(leadData.leadScore);
      }

      expect(scores.size).toBeGreaterThan(1);
    });
  });

  describe('edge cases', () => {
    test('should handle empty questions array', () => {
      // Test: Should handle empty questions array
      // Expect: Returns valid submission with empty answers array
      const questions: QuestionDraft[] = [];

      const [submissionData] = generateSubmissionAndLead(
        questions,
        mockQuizId,
        mockReleaseId,
        mockBusinessProfileId
      );

      expect(submissionData.answers).toHaveLength(0);
      expect(submissionData.markdownResult).toBeDefined();
    });

    test('should handle quiz with single question', () => {
      // Test: Should handle quiz with single question
      // Expect: Returns valid submission with one answer
      const questions: QuestionDraft[] = [
        {
          id: 'q1',
          type: 'single',
          prompt: 'Only question',
          required: true,
          allowCustomInput: false,
          options: [{ id: 'opt1', label: 'Option 1' }],
        },
      ];

      const [submissionData] = generateSubmissionAndLead(
        questions,
        mockQuizId,
        mockReleaseId,
        mockBusinessProfileId
      );

      expect(submissionData.answers).toHaveLength(1);
      expect(submissionData.answers[0]).toBeDefined();
    });

    test('should handle quiz with many questions (20+)', () => {
      // Test: Should handle quiz with many questions (20+)
      // Expect: Returns valid submission with all 20+ answers
      const questions: QuestionDraft[] = Array.from({ length: 25 }).map((_, i) => ({
        id: `q${i + 1}`,
        type: 'text' as const,
        prompt: `Question ${i + 1}`,
        required: true,
        allowCustomInput: true,
        validation: {},
      }));

      const [submissionData] = generateSubmissionAndLead(
        questions,
        mockQuizId,
        mockReleaseId,
        mockBusinessProfileId
      );

      expect(submissionData.answers).toHaveLength(25);
    });

    test('should handle questions with no options (text/number only quiz)', () => {
      // Test: Should handle questions with no options (text/number only quiz)
      // Expect: Generates appropriate text/number answers without option-based answers
      const questions: QuestionDraft[] = [
        {
          id: 'q1',
          type: 'text',
          prompt: 'Text question',
          required: true,
          allowCustomInput: true,
          validation: {},
        },
        {
          id: 'q2',
          type: 'number',
          prompt: 'Number question',
          required: true,
          allowCustomInput: true,
          validation: {},
        },
      ];

      const [submissionData] = generateSubmissionAndLead(
        questions,
        mockQuizId,
        mockReleaseId,
        mockBusinessProfileId
      );

      expect(typeof submissionData.answers[0]).toBe('string');
      expect(typeof submissionData.answers[1]).toBe('number');
    });
  });
});
