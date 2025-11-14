import { describe, expect, it, vi } from 'vitest';
import { assembleMdxFromPlan, sanitizeMarkdownForMDX } from '../assemble';
import type { ResultPlan } from '../types';

describe('sanitizeMarkdownForMDX', () => {
  it('escapes < characters outside code fences', () => {
    const input = 'Gross margin <5%\nNext line';
    const output = sanitizeMarkdownForMDX(input);
    expect(output).toBe('Gross margin &lt;5%\nNext line');
  });

  it('keeps fenced code blocks untouched while sanitizing the rest', () => {
    const input = ['```ts', 'const delta = a < b;', '```', 'Outside <3'].join('\n');
    const output = sanitizeMarkdownForMDX(input);
    expect(output).toContain('const delta = a < b;');
    expect(output).toContain('Outside &lt;3');
  });
});

describe('assembleMdxFromPlan', () => {
  it('replaces placeholders with rendered components (bullet-summary)', () => {
    const plan: ResultPlan = {
      md: '# Title\n\n[[BLOCK:intro]]\n\nBody paragraph.',
      blocks: {
        intro: {
          component: 'bullet-summary',
          props: {
            title: 'TL;DR',
            badge: 'Key Findings',
            content: ['Point A', 'Point B'],
          },
        },
      },
    };
    const mdx = assembleMdxFromPlan(plan);
    expect(mdx).toContain('<BulletSummary');
    expect(mdx).toContain('title="TL;DR"');
    expect(mdx).toContain('badge="Key Findings"');
    expect(mdx).toContain('content={["Point A","Point B"]}');
  });

  it('replaces placeholders with rendered components (paragraph-summary)', () => {
    const plan: ResultPlan = {
      md: '# Title\n\n[[BLOCK:intro]]\n\nBody paragraph.',
      blocks: {
        intro: {
          component: 'paragraph-summary',
          props: {
            title: 'TL;DR',
            badge: 'Key Findings',
            body: 'This is a summary paragraph.',
          },
        },
      },
    };
    const mdx = assembleMdxFromPlan(plan);
    expect(mdx).toContain('<ParagraphSummary');
    expect(mdx).toContain('title="TL;DR"');
    expect(mdx).toContain('badge="Key Findings"');
    expect(mdx).toContain('body="This is a summary paragraph."');
  });

  it('renders container with children array (kpi-group with kpi children)', () => {
    const plan: ResultPlan = {
      md: 'Metrics:\n\n[[BLOCK:metrics]]',
      blocks: {
        metrics: {
          component: 'kpi-group',
          props: {
            title: 'Current Performance',
            children: [
              { component: 'kpi', props: { label: 'Visitors', value: 12500, delta: '+18%' } },
              { component: 'kpi', props: { label: 'Conversion', value: '3.2%', delta: '-5%' } },
            ],
          },
        },
      },
    };
    const mdx = assembleMdxFromPlan(plan);
    expect(mdx).toContain('<KpiGroup');
    expect(mdx).toContain('title="Current Performance"');
    expect(mdx).toContain('<Kpi');
    expect(mdx).toContain('label="Visitors"');
    expect(mdx).toContain('value={12500}');
    expect(mdx).toContain('delta="+18%"');
  });

  it('silently removes placeholder when block spec is missing and logs warning', () => {
    const consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    const plan: ResultPlan = {
      md: '# Title\n\n[[BLOCK:preamble]]\n\nBody paragraph.',
      blocks: {}, // Empty - no spec for 'preamble'
    };

    const mdx = assembleMdxFromPlan(plan);

    // Should not contain the placeholder text
    expect(mdx).not.toContain('[[BLOCK:preamble]]');
    // Should contain the other content
    expect(mdx).toContain('# Title');
    expect(mdx).toContain('Body paragraph.');
    // Should have logged a warning
    expect(consoleWarnSpy).toHaveBeenCalledWith(
      '[assembleMdxFromPlan] Missing block spec for placeholder: [[BLOCK:preamble]]'
    );

    consoleWarnSpy.mockRestore();
  });

  it('removes inline malformed placeholders and logs warning', () => {
    const consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    const plan: ResultPlan = {
      md: '# Title\n\nThis starts with [[BLOCK:preamble]] some text.\n\nBody paragraph.',
      blocks: {
        preamble: {
          component: 'preamble',
          props: { body: 'Test' },
        },
      },
    };

    const mdx = assembleMdxFromPlan(plan);

    // Should not contain the placeholder text
    expect(mdx).not.toContain('[[BLOCK:preamble]]');
    // Should contain cleaned line (text remains, placeholder removed)
    expect(mdx).toContain('This starts with  some text.');
    expect(mdx).toContain('Body paragraph.');
    // Should have logged a warning about malformed placeholder
    expect(consoleWarnSpy).toHaveBeenCalledWith(
      '[assembleMdxFromPlan] Removing malformed inline placeholder: [[BLOCK:preamble]]. ' +
        'Placeholders must be on their own line.'
    );

    consoleWarnSpy.mockRestore();
  });

  it('removes line completely if it only contains a malformed placeholder', () => {
    const consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    const plan: ResultPlan = {
      md: '# Title\n\n  [[BLOCK:preamble]]  extra text\n\nBody paragraph.',
      blocks: {},
    };

    const mdx = assembleMdxFromPlan(plan);

    // Should not contain the placeholder
    expect(mdx).not.toContain('[[BLOCK:preamble]]');
    // Should keep the extra text
    expect(mdx).toContain('extra text');
    // Should contain other content
    expect(mdx).toContain('# Title');
    expect(mdx).toContain('Body paragraph.');

    consoleWarnSpy.mockRestore();
  });

  it('sanitizes markdown and serializes unsafe prop strings safely', () => {
    const plan: ResultPlan = {
      md: 'Observation: <5% change.\n\n[[BLOCK:note]]',
      blocks: {
        note: {
          component: 'paragraph-summary',
          props: {
            title: 'R&D > Ops',
            body: 'Use a < b comparison & keep calm.',
          },
        },
      },
    };

    const mdx = assembleMdxFromPlan(plan);

    expect(mdx).toContain('Observation: &lt;5% change.');
    expect(mdx).toContain('title={"R&D > Ops"}');
    expect(mdx).toContain('body={"Use a < b comparison & keep calm."}');
  });

  it('keeps fenced code blocks untouched while sanitizing surrounding markdown', () => {
    const plan: ResultPlan = {
      md: [
        'Summary <2x compared to plan.',
        '```md',
        '<TagShouldStay>',
        '```',
        '[[BLOCK:note]]',
        'Details continue here.',
      ].join('\n'),
      blocks: {
        note: {
          component: 'paragraph-summary',
          props: {
            title: 'Escapes',
            body: 'Fence test <passed>',
          },
        },
      },
    };

    const mdx = assembleMdxFromPlan(plan);

    expect(mdx).toContain('Summary &lt;2x compared to plan.');
    expect(mdx).toContain('```md');
    expect(mdx).toContain('<TagShouldStay>');
    expect(mdx).toContain('body={"Fence test <passed>"}');
  });
});
