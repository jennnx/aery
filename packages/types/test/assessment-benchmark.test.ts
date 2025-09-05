import { describe, it, expect } from 'vitest';
import { validateReleasePayload } from '../src/index';
import { baseQ } from './fixtures/release-base';

function sampleBenchmarks() {
  return [
    {
      id: 'bm1',
      name: 'Strategy Alignment',
      description: 'How well strategy aligns with goals',
      associatedQuestions: ['q1'],
      scoringRange: { min: 0, max: 10 },
      rubric: { mode: 'default' as const },
    },
    {
      id: 'bm2',
      name: 'Execution Maturity',
      description: '',
      associatedQuestions: ['q2'],
      scoringRange: { min: 0, max: 10 },
      rubric: { mode: 'default' as const },
    },
    {
      id: 'bm3',
      name: 'Data Readiness',
      associatedQuestions: ['q3'],
      scoringRange: { min: 0, max: 10 },
      rubric: { mode: 'default' as const },
    },
  ];
}

describe('assessment-benchmark validation', () => {
  it('accepts valid assessment with benchmarks and synthesis prompt', () => {
    const payload = {
      Q: baseQ,
      L: {
        quizType: 'assessment-benchmark' as const,
        benchmarks: sampleBenchmarks(),
        synthesisPrompt:
          'Synthesize benchmark scores into a scorecard. Calculate overall as average. Provide personalized advice.',
        outputTemplate: 'scorecard-table' as const,
      },
      C: {
        brandColor: '#4F46E5',
        welcome: { title: 'Welcome', bodyMarkdown: '...' },
      },
    };
    const res = validateReleasePayload(payload);
    expect(res.ok).toBe(true);
  });

  it('errors when benchmark references non-existent question id', () => {
    const payload = {
      Q: baseQ,
      L: {
        quizType: 'assessment-benchmark' as const,
        benchmarks: [
          ...sampleBenchmarks(),
          {
            id: 'bm4',
            name: 'Invalid',
            associatedQuestions: ['qx'],
            scoringRange: { min: 0, max: 10 },
            rubric: { mode: 'default' as const },
          },
        ],
        synthesisPrompt: 'Synthesize',
        outputTemplate: 'scorecard-table' as const,
      },
      C: {
        brandColor: '#4F46E5',
        welcome: { title: 'Welcome', bodyMarkdown: '...' },
      },
    };
    const res = validateReleasePayload(payload);
    expect(res.ok).toBe(false);
    if (!res.ok)
      expect(res.errors.join('\n')).toMatch(
        /associatedQuestions.*does not exist/
      );
  });

  it('errors without synthesisPrompt', () => {
    const payload = {
      Q: baseQ,
      L: {
        quizType: 'assessment-benchmark' as const,
        benchmarks: sampleBenchmarks(),
        outputTemplate: 'scorecard-table' as const,
      },
      C: {
        brandColor: '#4F46E5',
        welcome: { title: 'Welcome', bodyMarkdown: '...' },
      },
    } as const;
    const res = validateReleasePayload(payload);
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.errors.join('\n')).toMatch(/synthesisPrompt/);
  });

  it('errors when fewer than 3 benchmarks', () => {
    const payload = {
      Q: baseQ,
      L: {
        quizType: 'assessment-benchmark' as const,
        benchmarks: sampleBenchmarks().slice(0, 2),
        synthesisPrompt: 'p',
        outputTemplate: 'scorecard-table' as const,
      },
      C: {
        brandColor: '#4F46E5',
        welcome: { title: 't', bodyMarkdown: '...' },
      },
    } as const;
    const res = validateReleasePayload(payload);
    expect(res.ok).toBe(false);
  });

  it('errors on duplicate benchmark ids', () => {
    const bms = sampleBenchmarks();
    const payload = {
      Q: baseQ,
      L: {
        quizType: 'assessment-benchmark' as const,
        benchmarks: [bms[0], { ...bms[0] }, bms[2]],
        synthesisPrompt: 'p',
        outputTemplate: 'scorecard-table' as const,
      },
      C: {
        brandColor: '#4F46E5',
        welcome: { title: 't', bodyMarkdown: '...' },
      },
    } as const;
    const res = validateReleasePayload(payload);
    expect(res.ok).toBe(false);
  });
});
