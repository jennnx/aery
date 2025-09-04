import { describe, it, expect } from 'vitest';
import { validateReleasePayload } from './validate';

const baseQ = [
  {
    id: 'q1',
    type: 'single',
    prompt: 'Pick one',
    required: true,
    options: [
      { id: 'a', label: 'A' },
      { id: 'b', label: 'B' },
    ],
  },
];

const baseC = {
  brandColor: '#4F46E5',
  welcome: { title: 'Welcome', bodyMarkdown: '...' },
  leadGate: {
    enabled: true,
    required: false,
    fields: ['email'],
    formText: 'Join',
  },
};

describe('backend/convex/quizzes/validate', () => {
  it('happy path: minimal', () => {
    const payload = {
      Q: baseQ,
      L: { quizType: 'assessment-benchmark' },
      C: baseC,
    };
    const res = validateReleasePayload(payload);
    expect(res.ok).toBe(true);
  });

  // Migrated to quizType discriminator; legacy mode-specific tests removed

  it('fails: leadGate index out of range', () => {
    const payload = {
      Q: baseQ,
      L: { quizType: 'assessment-benchmark' },
      C: {
        ...baseC,
        leadGate: { ...baseC.leadGate, leadGateShowBeforeIndex: 10 },
      },
    } as const;
    const res = validateReleasePayload(payload);
    expect(res.ok).toBe(false);
  });
});
