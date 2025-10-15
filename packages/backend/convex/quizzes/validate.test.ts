import {
  createDefaultQuizDraft,
  createDefaultWelcomeScreen,
  QuizDraftPayloadSchema,
} from '@aery/types';
import { describe, expect, it } from 'vitest';
import { validateReleasePayload } from './validate';

describe('backend/convex/quizzes/validate', () => {
  it('happy path: minimal', () => {
    const payload = createDefaultQuizDraft();
    const res = validateReleasePayload(payload);
    // default draft does not pass validation test
    expect(res.ok).toBe(false);

    payload.C.welcome = createDefaultWelcomeScreen();
    payload.Q = [
      {
        type: 'text',
        id: '12345',
        allowCustomInput: true,
        validation: {},
        prompt: 'foo',
        required: true,
      },
    ];

    // but it does pass the default validaation test
    const parsed = QuizDraftPayloadSchema.parse(payload);

    const res2 = validateReleasePayload(parsed);
    expect(res2.ok).toBe(true);
  });

  // Additional publish-time invariants are enforced via shared validators.
});
