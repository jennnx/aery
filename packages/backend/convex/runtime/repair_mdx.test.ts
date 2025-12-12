import { describe, expect, it } from 'vitest';
import { repairMDX } from './repair_mdx';

describe('repairMDX', () => {
  describe('HTML entity decoding', () => {
    it('converts &quot; to curly quote', () => {
      const input = 'Your claims (e.g., &quot;50% less&quot;) lack evidence';
      const output = repairMDX(input);
      expect(output).toBe('Your claims (e.g., "50% less") lack evidence');
    });

    it('converts &amp; to &', () => {
      const input = 'Q&amp;A session';
      const output = repairMDX(input);
      expect(output).toBe('Q&A session');
    });

    it('decodes &lt; and &gt; in prose (unknown tags get re-escaped)', () => {
      const input = 'Use the &lt;Summary&gt; component';
      const output = repairMDX(input);
      // Unknown tags get escaped for safety, so we end up back with escaped form
      // But the entity was decoded first, then re-escaped by unknown tag handling
      expect(output).toContain('&lt;Summary&gt;');
    });

    it('decodes &lt; for known components', () => {
      const input = 'Use &lt;Score value="5" /&gt;';
      const output = repairMDX(input);
      expect(output).toContain('<Score value="5" />');
    });

    it('converts &gt; in prose to >', () => {
      const input = 'Values &gt; threshold';
      const output = repairMDX(input);
      expect(output).toBe('Values > threshold');
    });
  });

  describe('angle bracket comparisons', () => {
    it('converts <5 to fullwidth in prose', () => {
      const input = 'Your score is <5%';
      const output = repairMDX(input);
      expect(output).toBe('Your score is ＜5%');
    });

    it('converts < 5 (with space) to fullwidth', () => {
      const input = 'Values < 10 are low';
      const output = repairMDX(input);
      expect(output).toBe('Values ＜ 10 are low');
    });

    it('converts <$100 to fullwidth', () => {
      const input = 'Budget <$100 per month';
      const output = repairMDX(input);
      expect(output).toBe('Budget ＜$100 per month');
    });

    it('converts >5 to fullwidth', () => {
      const input = 'Efficiency >5x improvement';
      const output = repairMDX(input);
      expect(output).toBe('Efficiency ＞5x improvement');
    });

    it('converts > 10 (with space) to fullwidth', () => {
      const input = 'Results > 10 points';
      const output = repairMDX(input);
      expect(output).toBe('Results ＞ 10 points');
    });

    it('handles &lt;5 entity before number', () => {
      const input = 'Score is &lt;5%';
      const output = repairMDX(input);
      expect(output).toBe('Score is ＜5%');
    });

    it('handles &gt;5 entity before number', () => {
      const input = 'Score is &gt;5%';
      const output = repairMDX(input);
      expect(output).toBe('Score is ＞5%');
    });
  });

  describe('preserves valid JSX tags', () => {
    it('preserves known component tags', () => {
      const input = '<Score value="85" />';
      const output = repairMDX(input);
      expect(output).toBe('<Score value="85" />');
    });

    it('preserves closing tags', () => {
      const input = '</Summary>';
      const output = repairMDX(input);
      expect(output).toContain('Summary');
    });

    it('does not mangle tag with numeric prop value', () => {
      const input = '<Score value={5} />';
      const output = repairMDX(input);
      // The {5} gets converted to "5" by attribute repair
      expect(output).toBe('<Score value="5" />');
    });

    it('preserves self-closing syntax', () => {
      const input = '<Cta text="Click" href="https://example.com" />';
      const output = repairMDX(input);
      expect(output).toContain('/>');
    });
  });

  describe('protects inline code', () => {
    it('does not modify content inside inline code', () => {
      const input = 'Use `x < 5` for comparison';
      const output = repairMDX(input);
      expect(output).toBe('Use `x < 5` for comparison');
    });

    it('does not modify &lt; inside inline code', () => {
      const input = 'Write `&lt;div&gt;` in HTML';
      const output = repairMDX(input);
      expect(output).toBe('Write `&lt;div&gt;` in HTML');
    });

    it('handles multiple inline code blocks', () => {
      const input = 'Compare `a < b` and `c > d` values';
      const output = repairMDX(input);
      expect(output).toBe('Compare `a < b` and `c > d` values');
    });

    it('processes prose around inline code correctly', () => {
      const input = 'If score <5 use `low` else `high`';
      const output = repairMDX(input);
      expect(output).toBe('If score ＜5 use `low` else `high`');
    });
  });

  describe('protects fenced code blocks', () => {
    it('does not modify content inside fenced code blocks', () => {
      const input = `Here is code:

\`\`\`js
if (x < 5) {
  return true;
}
\`\`\`

End of example.`;
      const output = repairMDX(input);
      expect(output).toContain('if (x < 5)');
    });

    it('preserves fenced code with language tag (embedded in content)', () => {
      // Note: If the ENTIRE content is just a fenced block, it gets stripped as LLM cleanup
      // This test verifies fenced blocks embedded in other content are preserved
      const input = `Some prose here.

\`\`\`typescript
const check = value < 10;
\`\`\`

More prose.`;
      const output = repairMDX(input);
      expect(output).toContain('value < 10');
    });

    it('strips fenced code that wraps entire content (LLM cleanup)', () => {
      // When LLM wraps entire response in code fence, we strip it
      const input = `\`\`\`markdown
# Hello World
Score is <5 points.
\`\`\``;
      const output = repairMDX(input);
      expect(output).not.toContain('```');
      expect(output).toContain('# Hello World');
      // After stripping, the <5 in prose gets converted
      expect(output).toContain('＜5 points');
    });

    it('processes prose before and after fenced code', () => {
      const input = `Score <5 means low.

\`\`\`js
if (x < 5) {}
\`\`\`

Score >10 means high.`;
      const output = repairMDX(input);
      expect(output).toContain('Score ＜5 means low');
      expect(output).toContain('if (x < 5)');
      expect(output).toContain('Score ＞10 means high');
    });
  });

  describe('removes wrapping code fences', () => {
    it('strips opening code fence at start', () => {
      const input = '```markdown\n# Hello\nWorld';
      const output = repairMDX(input);
      expect(output).toBe('# Hello\nWorld');
    });

    it('strips closing code fence at end', () => {
      const input = '# Hello\nWorld\n```';
      const output = repairMDX(input);
      expect(output).toBe('# Hello\nWorld');
    });

    it('strips both fences when content is fully wrapped', () => {
      const input = '```mdx\n# Hello\nWorld\n```';
      const output = repairMDX(input);
      expect(output).toBe('# Hello\nWorld');
    });
  });

  describe('escapes unknown tags', () => {
    it('escapes unknown HTML-like tags', () => {
      const input = '<custom-element>content</custom-element>';
      const output = repairMDX(input);
      expect(output).toContain('&lt;custom-element&gt;');
    });

    it('escapes script tags for safety', () => {
      const input = '<script>alert("xss")</script>';
      const output = repairMDX(input);
      expect(output).toContain('&lt;script&gt;');
    });
  });

  describe('attribute repair', () => {
    it('converts smart quotes to straight quotes', () => {
      // Using Score which is a known component
      const input = '<Score label="Hello" />';
      const output = repairMDX(input);
      expect(output).toContain('label="Hello"');
    });

    it('converts single quotes to double quotes', () => {
      const input = "<Score label='Hello' />";
      const output = repairMDX(input);
      expect(output).toContain('label="Hello"');
    });

    it('quotes unquoted values', () => {
      const input = '<Score label=Hello />';
      const output = repairMDX(input);
      expect(output).toContain('label="Hello"');
    });

    it('attribute repair only runs on known components', () => {
      // Unknown tags get escaped, so attribute repair doesn't apply
      const input = "<UnknownTag title='Hello' />";
      const output = repairMDX(input);
      expect(output).toContain('&lt;UnknownTag');
    });
  });

  describe('component name normalization', () => {
    it('normalizes kebab-case to PascalCase', () => {
      const input = '<bullet-summary items="test" />';
      const output = repairMDX(input);
      expect(output).toContain('<BulletSummary');
    });

    it('normalizes lowercase to PascalCase', () => {
      const input = '<score value="5" />';
      const output = repairMDX(input);
      expect(output).toContain('<Score');
    });
  });

  describe('complex real-world examples', () => {
    it('handles marketing copy with comparisons', () => {
      const input = `## Your Results

Your efficiency score of <50% indicates room for improvement.
Companies with scores >80% typically see 2x better outcomes.

<Score value="45" label="Efficiency" />

Key findings:
- Response time <5 seconds is critical
- Budget >$1000/month recommended`;

      const output = repairMDX(input);
      expect(output).toContain('＜50%');
      expect(output).toContain('＞80%');
      expect(output).toContain('＜5 seconds');
      expect(output).toContain('＞$1000/month');
      expect(output).toContain('<Score value="45"');
    });

    it('handles mixed entities and raw characters', () => {
      const input = `Your score is &lt;50% which is <5 points below average.
The target is &gt;80% or >8 points.`;

      const output = repairMDX(input);
      expect(output).toContain('＜50%');
      expect(output).toContain('＜5 points');
      expect(output).toContain('＞80%');
      expect(output).toContain('＞8 points');
    });

    it('handles quoted text with curly quotes', () => {
      const input = `<Highlight title="Your &quot;fast&quot; delivery" />

The term &quot;Eco-friendly&quot; needs verification.`;

      const output = repairMDX(input);
      expect(output).toContain('Your "fast" delivery');
      expect(output).toContain('The term "Eco-friendly" needs');
    });

    it('preserves code examples in documentation-style content', () => {
      const input = `## How to Use

Set threshold with \`value < 10\` syntax:

\`\`\`js
const isLow = score < 5;
const isHigh = score > 95;
\`\`\`

Values <5 are considered critical.`;

      const output = repairMDX(input);
      expect(output).toContain('`value < 10`');
      expect(output).toContain('score < 5');
      expect(output).toContain('score > 95');
      expect(output).toContain('Values ＜5 are considered');
    });
  });

  describe('edge cases', () => {
    it('handles empty input', () => {
      expect(repairMDX('')).toBe('');
    });

    it('handles input with only whitespace', () => {
      expect(repairMDX('   \n\n   ')).toBe('   \n\n   ');
    });

    it('handles mathematical expressions', () => {
      // x < y where y is not a number - should stay as <
      const input = 'If x < y then proceed';
      const output = repairMDX(input);
      expect(output).toBe('If x < y then proceed');
    });

    it('handles arrow syntax', () => {
      const input = 'Step 1 -> Step 2 <- Step 3';
      const output = repairMDX(input);
      expect(output).toBe('Step 1 -> Step 2 <- Step 3');
    });

    it('passes through HTML comments unchanged', () => {
      // HTML comments don't match the tag regex (requires letter after <)
      // MDX handles comments natively, so this is fine
      const input = '<!-- This is a comment -->';
      const output = repairMDX(input);
      expect(output).toBe('<!-- This is a comment -->');
    });

    it('handles consecutive angle brackets', () => {
      const input = 'Range: <5 to >10';
      const output = repairMDX(input);
      expect(output).toBe('Range: ＜5 to ＞10');
    });

    it('handles currency symbols', () => {
      const input = 'Budget: <€50, <£30, <¥1000';
      const output = repairMDX(input);
      expect(output).toBe('Budget: ＜€50, ＜£30, ＜¥1000');
    });
  });
});
