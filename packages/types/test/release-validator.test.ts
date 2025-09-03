import { describe, it, expect } from 'vitest';
import { validateReleasePayload } from '../src/index';
import { baseQ } from './fixtures/release-base';

describe('validateReleasePayload', () => {
  it('accepts minimal happy path', () => {
    const payload = {
      Q: baseQ,
      L: { quizType: 'assessment-benchmark' },
      C: {
        brandColor: '#4F46E5',
        welcome: { title: 'Welcome', bodyMarkdown: '...' },
        leadGate: {
          enabled: true,
          required: false,
          fields: ['email'],
          formText: 'Join',
          marketingConsent: { label: 'ok', required: false },
        },
      },
      metadata: {
        quizType: 'assessment-benchmark',
        version: 1,
        publishedAt: Date.now(),
        publishedBy: 'user_1',
        goal: 'generate-leads',
      },
    };
    const res = validateReleasePayload(payload);
    expect(res.ok).toBe(true);
  });

  it('rejects when metadata.quizType does not match L.quizType', () => {
    const payload = {
      Q: baseQ,
      L: { quizType: 'assessment-benchmark' },
      C: {
        brandColor: '#4F46E5',
        welcome: { title: 'Welcome', bodyMarkdown: '...' },
      },
      metadata: {
        quizType: 'assessment-personalization', // mismatch
        version: 1,
        publishedAt: Date.now(),
        publishedBy: 'user_1',
        goal: 'generate-leads',
      },
    } as const;
    const res = validateReleasePayload(payload);
    expect(res.ok).toBe(false);
  });

  it('rejects invalid leadGate index when enabled', () => {
    const payload = {
      Q: baseQ,
      L: { quizType: 'assessment-benchmark' },
      C: {
        brandColor: '#4F46E5',
        welcome: { title: 'Welcome', bodyMarkdown: '...' },
        leadGate: {
          enabled: true,
          required: false,
          fields: ['email'],
          leadGateShowBeforeIndex: 999,
          formText: 'Join',
        },
      },
      metadata: {
        quizType: 'assessment-benchmark',
        version: 1,
        publishedAt: Date.now(),
        publishedBy: 'u',
        goal: 'generate-leads',
      },
    };
    const res = validateReleasePayload(payload);
    expect(res.ok).toBe(false);
  });

  it('rejects numeric op on non-numeric question', () => {
    const payload = {
      Q: baseQ,
      L: {
        quizType: 'assessment-benchmark',
        eligibility: {
          logic: 'AND',
          rules: [
            { questionId: 'q3', op: '>=', value: 18 }, // q3 is shortText(text)
          ],
        },
      },
      C: {
        brandColor: '#4F46E5',
        welcome: { title: 'Welcome', bodyMarkdown: '...' },
      },
      metadata: {
        quizType: 'assessment-benchmark',
        version: 1,
        publishedAt: Date.now(),
        publishedBy: 'u',
        goal: 'generate-leads',
      },
    };
    const res = validateReleasePayload(payload);
    expect(res.ok).toBe(false);
    if (res.ok === false) {
      expect(res.errors.join('\n')).toMatch(/numeric operator/);
    }
  });

  it('accepts numeric op on shortText(number)', () => {
    const payload = {
      Q: baseQ,
      L: {
        quizType: 'assessment-benchmark',
        eligibility: {
          logic: 'AND',
          rules: [{ questionId: 'q4', op: '>=', value: 18 }],
        },
      },
      C: {
        brandColor: '#4F46E5',
        welcome: { title: 'Welcome', bodyMarkdown: '...' },
      },
      metadata: {
        quizType: 'assessment-benchmark',
        version: 1,
        publishedAt: Date.now(),
        publishedBy: 'u',
        goal: 'generate-leads',
      },
    };
    const res = validateReleasePayload(payload);
    expect(res.ok).toBe(true);
  });

  // Removed ineligible requirement in new schema

  it('errors on duplicate question ids', () => {
    const payload = {
      Q: [
        ...baseQ,
        { ...baseQ[0], id: 'q1' }, // duplicate id
      ],
      L: { quizType: 'assessment-benchmark' },
      C: {
        brandColor: '#4F46E5',
        welcome: { title: 'Welcome', bodyMarkdown: '...' },
      },
      metadata: {
        quizType: 'assessment-benchmark',
        version: 1,
        publishedAt: Date.now(),
        publishedBy: 'u',
        goal: 'generate-leads',
      },
    };
    const res = validateReleasePayload(payload);
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.errors.join('\n')).toMatch(/duplicate question id/);
  });

  it('errors on duplicate option ids within a question', () => {
    const qWithDup = {
      ...baseQ[0],
      options: [
        { id: 'a', label: 'A' },
        { id: 'a', label: 'A again' },
      ],
    };
    const payload = {
      Q: [qWithDup, baseQ[1], baseQ[2], baseQ[3]],
      L: { quizType: 'assessment-benchmark' },
      C: {
        brandColor: '#4F46E5',
        welcome: { title: 'Welcome', bodyMarkdown: '...' },
      },
      metadata: {
        quizType: 'assessment-benchmark',
        version: 1,
        publishedAt: Date.now(),
        publishedBy: 'u',
        goal: 'generate-leads',
      },
    };
    const res = validateReleasePayload(payload);
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.errors.join('\n')).toMatch(/duplicate option id/);
  });

  it('allows aiChecks without results.ineligible (new schema)', () => {
    const payload = {
      Q: baseQ,
      L: {
        quizType: 'assessment-benchmark',
        eligibility: {
          logic: 'AND',
          aiChecks: [{ questionId: 'q3', prompt: 'p', model: 'm' }],
        },
      },
      C: {
        brandColor: '#4F46E5',
        welcome: { title: 'Welcome', bodyMarkdown: '...' },
      },
      metadata: {
        quizType: 'assessment-benchmark',
        version: 1,
        publishedAt: Date.now(),
        publishedBy: 'u',
        goal: 'generate-leads',
      },
    };
    const res = validateReleasePayload(payload);
    expect(res.ok).toBe(true);
  });

  it('errors when aiCheck references non-existent question', () => {
    const payload = {
      Q: baseQ,
      L: {
        quizType: 'assessment-benchmark',
        eligibility: {
          logic: 'AND',
          aiChecks: [{ questionId: 'qx', prompt: 'p', model: 'm' }],
        },
      },
      C: {
        brandColor: '#4F46E5',
        welcome: { title: 'Welcome', bodyMarkdown: '...' },
      },
      metadata: {
        quizType: 'assessment-benchmark',
        version: 1,
        publishedAt: Date.now(),
        publishedBy: 'u',
        goal: 'generate-leads',
      },
    };
    const res = validateReleasePayload(payload);
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.errors.join('\n')).toMatch(/does not exist in Q/);
  });

  it('errors when aiCheck references non-shortText question', () => {
    const payload = {
      Q: baseQ,
      L: {
        quizType: 'assessment-benchmark',
        eligibility: {
          logic: 'AND',
          aiChecks: [{ questionId: 'q2', prompt: 'p', model: 'm' }],
        },
      },
      C: {
        brandColor: '#4F46E5',
        welcome: { title: 'Welcome', bodyMarkdown: '...' },
      },
      metadata: {
        quizType: 'assessment-benchmark',
        version: 1,
        publishedAt: Date.now(),
        publishedBy: 'u',
        goal: 'generate-leads',
      },
    };
    const res = validateReleasePayload(payload);
    expect(res.ok).toBe(false);
    if (!res.ok)
      expect(res.errors.join('\n')).toMatch(
        /must reference a shortText question/
      );
  });

  it("errors: 'in' operator on likert", () => {
    const payload = {
      Q: baseQ,
      L: {
        quizType: 'assessment-benchmark',
        eligibility: {
          logic: 'AND',
          rules: [{ questionId: 'q2', op: 'in', value: ['a'] }],
        },
      },
      C: {
        brandColor: '#4F46E5',
        welcome: { title: 'Welcome', bodyMarkdown: '...' },
      },
      metadata: {
        quizType: 'assessment-benchmark',
        version: 1,
        publishedAt: Date.now(),
        publishedBy: 'u',
        goal: 'generate-leads',
      },
    };
    const res = validateReleasePayload(payload);
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.errors.join('\n')).toMatch(/'in' is only allowed/);
  });

  it("errors: 'contains' on shortText(number)", () => {
    const payload = {
      Q: baseQ,
      L: {
        quizType: 'assessment-benchmark',
        eligibility: {
          logic: 'AND',
          rules: [{ questionId: 'q4', op: 'contains', value: 'x' }],
        },
      },
      C: {
        brandColor: '#4F46E5',
        welcome: { title: 'Welcome', bodyMarkdown: '...' },
      },
      metadata: {
        quizType: 'assessment-benchmark',
        version: 1,
        publishedAt: Date.now(),
        publishedBy: 'u',
        goal: 'generate-leads',
      },
    };
    const res = validateReleasePayload(payload);
    expect(res.ok).toBe(false);
    if (!res.ok)
      expect(res.errors.join('\n')).toMatch(/contains.*shortText\(text\)/);
  });

  it('errors: numeric op on single-select', () => {
    const payload = {
      Q: baseQ,
      L: {
        quizType: 'assessment-benchmark',
        eligibility: {
          logic: 'AND',
          rules: [{ questionId: 'q1', op: '>=', value: 1 }],
        },
      },
      C: {
        brandColor: '#4F46E5',
        welcome: { title: 'Welcome', bodyMarkdown: '...' },
      },
      metadata: {
        quizType: 'assessment-benchmark',
        version: 1,
        publishedAt: Date.now(),
        publishedBy: 'u',
        goal: 'generate-leads',
      },
    };
    const res = validateReleasePayload(payload);
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.errors.join('\n')).toMatch(/numeric operator/);
  });

  it('errors: numeric op value must be number', () => {
    const payload = {
      Q: baseQ,
      L: {
        quizType: 'assessment-benchmark',
        eligibility: {
          logic: 'AND',
          rules: [{ questionId: 'q2', op: '>=', value: '3' }],
        },
      },
      C: {
        brandColor: '#4F46E5',
        welcome: { title: 'Welcome', bodyMarkdown: '...' },
      },
      metadata: {
        quizType: 'assessment-benchmark',
        version: 1,
        publishedAt: Date.now(),
        publishedBy: 'u',
        goal: 'generate-leads',
      },
    };
    const res = validateReleasePayload(payload);
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.errors.join('\n')).toMatch(/must be a number/);
  });

  it('errors: leadGate enabled requires fields non-empty', () => {
    const payload = {
      Q: baseQ,
      L: { quizType: 'assessment-benchmark' },
      C: {
        brandColor: '#4F46E5',
        welcome: { title: 'Welcome', bodyMarkdown: '...' },
        leadGate: {
          enabled: true,
          required: false,
          fields: [],
          formText: 'Join',
        },
      },
      metadata: {
        quizType: 'assessment-benchmark',
        version: 1,
        publishedAt: Date.now(),
        publishedBy: 'u',
        goal: 'generate-leads',
      },
    };
    const res = validateReleasePayload(payload);
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.errors.join('\n')).toMatch(/leadGate/);
  });

  it('errors: leadGate fields must be supported keys', () => {
    const payload = {
      Q: baseQ,
      L: { quizType: 'assessment-benchmark' },
      C: {
        brandColor: '#4F46E5',
        welcome: { title: 'Welcome', bodyMarkdown: '...' },
        leadGate: {
          enabled: true,
          required: false,
          fields: ['company'],
          formText: 'Join',
        },
      },
      metadata: {
        quizType: 'assessment-benchmark',
        version: 1,
        publishedAt: Date.now(),
        publishedBy: 'u',
        goal: 'generate-leads',
      },
    };
    const res = validateReleasePayload(payload);
    expect(res.ok).toBe(false);
    if (!res.ok)
      expect(res.errors.join('\n')).toMatch(/C\.leadGate\.fields\[0\]/);
  });

  it('accepts consent required without privacyLink', () => {
    const payload = {
      Q: baseQ,
      L: { quizType: 'assessment-benchmark' },
      C: {
        brandColor: '#4F46E5',
        welcome: { title: 'Welcome', bodyMarkdown: '...' },
        leadGate: {
          enabled: true,
          required: false,
          fields: ['email'],
          formText: 'Join',
          marketingConsent: { label: 'x', required: true },
        },
      },
      metadata: {
        quizType: 'assessment-benchmark',
        version: 1,
        publishedAt: Date.now(),
        publishedBy: 'u',
        goal: 'generate-leads',
      },
    };
    const res = validateReleasePayload(payload);
    expect(res.ok).toBe(true);
  });

  // Prompt placeholder checks removed with results schema removal
});
