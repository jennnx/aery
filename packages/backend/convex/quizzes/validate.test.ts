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
};

const baseL = {
  quizType: 'diagnostic' as const,
  themes: [
    { id: 't1', name: 'A', description: 'd' },
    { id: 't2', name: 'B', description: 'd' },
    { id: 't3', name: 'C', description: 'd' },
  ],
};

describe('backend/convex/quizzes/validate', () => {
  it('happy path: minimal', () => {
    const payload = {
      Q: baseQ,
      L: baseL,
      C: baseC,
    };
    const res = validateReleasePayload(payload);
    expect(res.ok).toBe(true);
  });

  // Migrated to quizType discriminator; legacy mode-specific tests removed
});
