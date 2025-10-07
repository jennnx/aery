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
  welcome: {
    enabled: true,
    layout: 'full',
    title: 'Welcome',
    subtitle: 'We are glad you are here',
    ctaLabel: 'Start quiz',
  },
  theme: {
    primaryColor: '#4F46E5',
    textColor: '#111827',
    backgroundColor: '#FFFFFF',
    fontFamily: 'Inter',
    fontScale: 'md',
    spaceScale: [0.9],
    radius: 'md',
  },
};

describe('backend/convex/quizzes/validate', () => {
  it('happy path: minimal', () => {
    const payload = {
      Q: baseQ,
      C: baseC,
      results: {
        prompt: 'Write a helpful summary.',
        knobs: { length: 'medium', tone: 'professional' },
      },
    };
    const res = validateReleasePayload(payload);
    expect(res.ok).toBe(true);
  });

  // Additional publish-time invariants are enforced via shared validators.
});
