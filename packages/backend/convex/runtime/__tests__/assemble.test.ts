import { describe, expect, it } from 'vitest';
import { assembleMdxFromPlan } from '../assemble';
import type { ResultPlan } from '../types';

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
});
