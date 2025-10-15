import {
  createDefaultQuizDraft,
  createDefaultWelcomeScreen,
  validateDraftAsRelease,
} from '@aery/types';
import { describe, expect, test } from 'vitest';
import { formatValidationError } from './format-validation-error';

describe('formatValidationError', () => {
  describe('Question errors', () => {
    test('formats question-level prompt error', () => {
      const error = '$.Q[0].prompt: Required';
      const result = formatValidationError(error);

      expect(result).toBe('Question 1 - Prompt: Required');
    });

    test('formats question error with index', () => {
      const error = '$.Q[2].prompt: String must contain at least 1 character(s)';
      const result = formatValidationError(error);

      expect(result).toBe('Question 3 - Prompt: String must contain at least 1 character(s)');
    });

    test('formats question without subpath', () => {
      const error = '$.Q[0]: Invalid question type';
      const result = formatValidationError(error);

      expect(result).toBe('Question 1: Invalid question type');
    });

    test('formats question hintText error', () => {
      const error = '$.Q[1].hintText: Too long';
      const result = formatValidationError(error);

      expect(result).toBe('Question 2 - HintText: Too long');
    });
  });

  describe('Question option errors', () => {
    test('formats option label error', () => {
      const error = '$.Q[0].options[0].label: String must contain at least 1 character(s)';
      const result = formatValidationError(error);

      expect(result).toBe(
        'Question 1, Option 1 - Label: String must contain at least 1 character(s)'
      );
    });

    test('formats option error without field', () => {
      const error = '$.Q[2].options[1]: Invalid option';
      const result = formatValidationError(error);

      expect(result).toBe('Question 3, Option 2: Invalid option');
    });

    test('formats option id error', () => {
      const error = "$.Q[0].options[2].id: duplicate option id 'opt_a'";
      const result = formatValidationError(error);

      expect(result).toBe("Question 1, Option 3 - Id: duplicate option id 'opt_a'");
    });

    test('formats multiple option errors with different indices', () => {
      const error1 = '$.Q[1].options[0].label: Required';
      const error2 = '$.Q[1].options[3].label: Too short';

      expect(formatValidationError(error1)).toBe('Question 2, Option 1 - Label: Required');
      expect(formatValidationError(error2)).toBe('Question 2, Option 4 - Label: Too short');
    });
  });

  describe('Results errors', () => {
    test('formats results prompt error', () => {
      const error = '$.results.prompt: Required';
      const result = formatValidationError(error);

      expect(result).toBe('Results - Prompt: Required');
    });

    test('formats results error without field', () => {
      const error = '$.results: Invalid results configuration';
      const result = formatValidationError(error);

      expect(result).toBe('Results: Invalid results configuration');
    });

    test('formats results with nested field', () => {
      const error = '$.results.someField: Invalid value';
      const result = formatValidationError(error);

      expect(result).toBe('Results - SomeField: Invalid value');
    });
  });

  describe('Config errors', () => {
    test('formats theme primaryColor error', () => {
      const error = '$.C.theme.primaryColor: Invalid hex color';
      const result = formatValidationError(error);

      expect(result).toBe('Theme - Primary Color: Invalid hex color');
    });

    test('formats theme backgroundColor error', () => {
      const error = '$.C.theme.backgroundColor: primaryColor must be a hex color';
      const result = formatValidationError(error);

      expect(result).toBe('Theme - Background Color: primaryColor must be a hex color');
    });

    test('formats welcome screen title error', () => {
      const error = '$.C.welcome.title: String must contain at most 160 character(s)';
      const result = formatValidationError(error);

      expect(result).toBe('Welcome Screen - Title: String must contain at most 160 character(s)');
    });

    test('formats welcome screen subtitle error', () => {
      const error = '$.C.welcome.subtitle: Too long';
      const result = formatValidationError(error);

      expect(result).toBe('Welcome Screen - Subtitle: Too long');
    });

    test('formats assistantLogo error', () => {
      const error = '$.C.assistantLogo: Invalid logo configuration';
      const result = formatValidationError(error);

      expect(result).toBe('Assistant Logo: Invalid logo configuration');
    });

    test('formats generic config field error', () => {
      const error = '$.C.showProgress: Expected boolean, received string';
      const result = formatValidationError(error);

      expect(result).toBe('Config - Show Progress: Expected boolean, received string');
    });

    test('formats camelCase config field to readable format', () => {
      const error = '$.C.displayAeryLogo: Invalid value';
      const result = formatValidationError(error);

      expect(result).toBe('Config - Display Aery Logo: Invalid value');
    });
  });

  describe('Root-level and edge cases', () => {
    test('formats root-level error', () => {
      const error = '$: Invalid payload';
      const result = formatValidationError(error);

      expect(result).toBe('Invalid payload');
    });

    test('formats error without colon separator', () => {
      const error = 'Invalid payload';
      const result = formatValidationError(error);

      // When there's no colon, the whole string is treated as the path
      // and message defaults to "Invalid value", resulting in "pathStr: Invalid value"
      expect(result).toBe('Invalid payload: Invalid value');
    });

    test('handles error with colon in message', () => {
      const error = '$.Q[0].prompt: Expected string: got number';
      const result = formatValidationError(error);

      expect(result).toBe('Question 1 - Prompt: Expected string: got number');
    });

    test('handles error with multiple colons in message', () => {
      const error = '$.results.prompt: Error: validation failed: check input';
      const result = formatValidationError(error);

      expect(result).toBe('Results - Prompt: Error: validation failed: check input');
    });

    test('handles empty message after colon', () => {
      const error = '$.Q[0].prompt: ';
      const result = formatValidationError(error);

      expect(result).toBe('Question 1 - Prompt: Invalid value');
    });

    test('uses fallback for paths not matching known patterns', () => {
      const error = '$.unknown.deeply.nested.path: Some error';
      const result = formatValidationError(error);

      expect(result).toBe('$.unknown.deeply.nested.path: Some error');
    });
  });

  describe('Integration with validateDraftAsRelease', () => {
    test('formats real validation errors from empty draft', () => {
      const draft = createDefaultQuizDraft();
      draft.C.welcome = createDefaultWelcomeScreen();
      const validation = validateDraftAsRelease(draft);

      expect(validation.ok).toBe(false);
      if (!validation.ok) {
        const formattedErrors = validation.errors.map(formatValidationError);

        // Empty draft should fail because Q array is empty (must have at least 1 question)
        expect(formattedErrors).toContain('Questions: Array must contain at least 1 element(s)');
      }
    });

    test('formats validation errors from draft with invalid question', () => {
      const draft = createDefaultQuizDraft();

      // Add a question with missing required fields
      draft.Q = [
        // @ts-expect-error intentionally providing an invalid object for tests
        {
          id: 'q1',
          type: 'single' as const,
          // Missing prompt, options, etc.
        },
      ];

      const validation = validateDraftAsRelease(draft);

      expect(validation.ok).toBe(false);
      if (!validation.ok) {
        const formattedErrors = validation.errors.map(formatValidationError);

        // Should have exact error messages for missing fields
        expect(formattedErrors).toContain('Question 1 - Prompt: Required');
        expect(formattedErrors).toContain('Question 1 - Options: Required');
        expect(formattedErrors).toContain('Question 1 - AllowCustomInput: Required');
      }
    });

    test('formats validation errors for question with empty option labels', () => {
      const draft = createDefaultQuizDraft();

      draft.Q = [
        // @ts-expect-error intentionally providing an invalid object for tests
        {
          id: 'q1',
          type: 'single' as const,
          prompt: 'What is your favorite color?',
          options: [
            { id: 'opt1', label: '' }, // Empty label should trigger error
            { id: 'opt2', label: 'Blue' },
          ],
          allowCustomInput: false,
          validation: {},
        },
      ];

      const validation = validateDraftAsRelease(draft);

      expect(validation.ok).toBe(false);
      if (!validation.ok) {
        const formattedErrors = validation.errors.map(formatValidationError);

        // Should have exact error about empty option label
        expect(formattedErrors).toContain(
          'Question 1, Option 1 - Label: label must contain at least one non-whitespace character'
        );
      }
    });

    test('formats validation errors for invalid theme color', () => {
      const draft = createDefaultQuizDraft();

      // Set invalid hex color
      draft.C.theme.primaryColor = 'not-a-color';

      draft.Q = [
        {
          id: 'q1',
          type: 'text' as const,
          prompt: 'Test question',
          allowCustomInput: true,
          validation: {},
          required: true,
        },
      ];

      const validation = validateDraftAsRelease(draft);

      expect(validation.ok).toBe(false);
      if (!validation.ok) {
        const formattedErrors = validation.errors.map(formatValidationError);

        // Should have exact error about invalid hex color
        expect(formattedErrors).toContain(
          'Theme - Primary Color: primaryColor must be a hex color'
        );
      }
    });

    test('formats validation errors for missing results prompt', () => {
      const draft = createDefaultQuizDraft();

      // Clear results prompt
      draft.results.prompt = '';

      draft.Q = [
        {
          id: 'q1',
          type: 'text' as const,
          prompt: 'Test question',
          allowCustomInput: true,
          validation: {},
          required: true,
        },
      ];

      const validation = validateDraftAsRelease(draft);

      expect(validation.ok).toBe(false);
      if (!validation.ok) {
        const formattedErrors = validation.errors.map(formatValidationError);

        // Should have exact error about missing results prompt
        expect(formattedErrors).toContain(
          'Results - Prompt: results.prompt must contain at least one non-whitespace character'
        );
      }
    });
  });
});
