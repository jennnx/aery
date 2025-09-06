import { describe, it, expect } from 'vitest';
import { validateReleasePayload } from '../src/index';
import { baseQ } from './fixtures/release-base';

function makeTheme(id: string, name = 'Name', description = 'Desc') {
  return { id, name, description };
}

function validDiagnosticL(n = 3) {
  const themes = Array.from({ length: n }).map((_, i) =>
    makeTheme(`t${i + 1}`, `Theme ${i + 1}`, `Desc ${i + 1}`)
  );
  return { quizType: 'diagnostic' as const, themes, instruction: 'Guide' };
}

describe('diagnostic logic validation', () => {
  it('accepts 3–7 well-formed themes', () => {
    const payload = {
      Q: baseQ,
      L: validDiagnosticL(3),
      C: {
        brandColor: '#4F46E5',
        welcome: { title: 'Welcome', bodyMarkdown: '...' },
      },
    } as const;
    const res = validateReleasePayload(payload);
    expect(res.ok).toBe(true);
  });

  it('fails when fewer than 3 themes', () => {
    const payload = {
      Q: baseQ,
      L: validDiagnosticL(2),
      C: {
        brandColor: '#4F46E5',
        welcome: { title: 'Welcome', bodyMarkdown: '...' },
      },
    } as const;
    const res = validateReleasePayload(payload);
    expect(res.ok).toBe(false);
  });

  it('fails when more than 7 themes', () => {
    const payload = {
      Q: baseQ,
      L: validDiagnosticL(8),
      C: {
        brandColor: '#4F46E5',
        welcome: { title: 'Welcome', bodyMarkdown: '...' },
      },
    } as const;
    const res = validateReleasePayload(payload);
    expect(res.ok).toBe(false);
  });

  it('fails on empty name/description', () => {
    const payload = {
      Q: baseQ,
      L: {
        quizType: 'diagnostic' as const,
        themes: [
          { id: 'a', name: '', description: 'x' },
          { id: 'b', name: 'b', description: '' },
          { id: 'c', name: 'c', description: 'c' },
        ],
      },
      C: {
        brandColor: '#4F46E5',
        welcome: { title: 'Welcome', bodyMarkdown: '...' },
      },
    } as const;
    const res = validateReleasePayload(payload);
    expect(res.ok).toBe(false);
  });

  it('fails on duplicate theme ids', () => {
    const payload = {
      Q: baseQ,
      L: {
        quizType: 'diagnostic' as const,
        themes: [makeTheme('dup'), makeTheme('dup'), makeTheme('c')],
      },
      C: {
        brandColor: '#4F46E5',
        welcome: { title: 'Welcome', bodyMarkdown: '...' },
      },
    } as const;
    const res = validateReleasePayload(payload);
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.errors.join('\n')).toMatch(/duplicate theme id/);
  });

  it('accepts when Config omits optional fields (brandColor, welcome)', () => {
    const payload = {
      Q: baseQ,
      L: validDiagnosticL(3),
      C: {},
    } as const;
    const res = validateReleasePayload(payload);
    expect(res.ok).toBe(true);
  });

  it('accepts non-empty or omitted instruction; rejects whitespace-only instruction', () => {
    const ok = validateReleasePayload({
      Q: baseQ,
      L: {
        quizType: 'diagnostic',
        themes: [makeTheme('a'), makeTheme('b'), makeTheme('c')],
        instruction: 'ok',
      },
      C: {
        brandColor: '#4F46E5',
        welcome: { title: 'Welcome', bodyMarkdown: '...' },
      },
    });
    expect(ok.ok).toBe(true);

    const omitted = validateReleasePayload({
      Q: baseQ,
      L: {
        quizType: 'diagnostic',
        themes: [makeTheme('a'), makeTheme('b'), makeTheme('c')],
      },
      C: {
        brandColor: '#4F46E5',
        welcome: { title: 'Welcome', bodyMarkdown: '...' },
      },
    });
    expect(omitted.ok).toBe(true);

    const bad = validateReleasePayload({
      Q: baseQ,
      L: {
        quizType: 'diagnostic',
        themes: [makeTheme('a'), makeTheme('b'), makeTheme('c')],
        instruction: '   ',
      },
      C: {
        brandColor: '#4F46E5',
        welcome: { title: 'Welcome', bodyMarkdown: '...' },
      },
    });
    expect(bad.ok).toBe(false);
  });
});
