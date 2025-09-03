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

const baseMeta = {
  quizType: 'assessment-benchmark',
  version: 1,
  publishedAt: Date.now(),
  publishedBy: 'u',
  goal: 'generate-leads' as const,
};

describe('backend/convex/quizzes/validate', () => {
  it('happy path: minimal', () => {
    const payload = {
      Q: baseQ,
      L: { quizType: 'assessment-benchmark' },
      C: baseC,
      metadata: baseMeta,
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
      metadata: baseMeta,
    } as const;
    const res = validateReleasePayload(payload);
    expect(res.ok).toBe(false);
  });

  // Removed AI prompt requirement tests
});
