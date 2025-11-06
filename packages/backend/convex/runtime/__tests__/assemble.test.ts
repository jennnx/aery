import { describe, expect, it } from 'vitest';
import { assembleMdxFromPlan } from '../assemble';
import type { ResultPlan } from '../types';

describe('assembleMdxFromPlan', () => {
  it('replaces placeholders with rendered components (snapshot with richText)', () => {
    const plan: ResultPlan = {
      md: '# Title\n\n[[BLOCK:intro]]\n\nBody paragraph.',
      blocks: {
        intro: {
          component: 'snapshot',
          props: {
            title: 'TL;DR',
            badge: 'Key Findings',
            richText: '- Point A\n- Point B',
          },
        },
      },
    };
    const mdx = assembleMdxFromPlan(plan);
    expect(mdx).toContain('<SnapShot');
    expect(mdx).toContain('title="TL;DR"');
    expect(mdx).toContain('badge="Key Findings"');
    // richText should be inserted as children and not as an attribute
    expect(mdx).not.toContain('richText=');
    expect(mdx).toContain('- Point A');
    expect(mdx).toContain('- Point B');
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
