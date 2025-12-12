import { describe, expect, test } from 'vitest';
import { repairMDX } from '../repair_mdx';

describe('repairMDX', () => {
  describe('angle bracket escaping', () => {
    test('converts < followed by digit to fullwidth', () => {
      expect(repairMDX('Runtime is <5%')).toBe('Runtime is ＜5%');
      expect(repairMDX('Score was <10')).toBe('Score was ＜10');
    });

    test('converts < followed by space and digit to fullwidth', () => {
      expect(repairMDX('Value is < 5')).toBe('Value is ＜ 5');
      expect(repairMDX('Time is < 10 minutes')).toBe('Time is ＜ 10 minutes');
    });

    test('converts < followed by currency symbol to fullwidth', () => {
      expect(repairMDX('Price is <$100')).toBe('Price is ＜$100');
      expect(repairMDX('Budget is <€50')).toBe('Budget is ＜€50');
    });

    test('preserves valid JSX tags', () => {
      expect(repairMDX('<Score value={10} />')).toContain('<Score');
      expect(repairMDX('</Score>')).toBe('</Score>');
    });

    test('preserves closing tags', () => {
      expect(repairMDX('</div>')).toBe('&lt;/div&gt;'); // unknown tag gets escaped
      expect(repairMDX('</Score>')).toBe('</Score>'); // known tag preserved
    });
  });

  test('strips code fences', () => {
    const input = '```markdown\n# Title\n```';
    expect(repairMDX(input)).toBe('# Title');
  });

  test('normalizes component names (casing)', () => {
    const input = '<score value={10} /><cta href="..." />';
    expect(repairMDX(input)).toContain('<Score value="10" />');
    expect(repairMDX(input)).toContain('<Cta href="..." />');
  });

  test('normalizes component names (kebab to pascal)', () => {
    const input = '<kpi-card value={10} />';
    expect(repairMDX(input)).toBe('<Kpi value="10" />');
  });

  test('fixes attribute quotes', () => {
    const input = '<Score label=’My Label’ value="10" />';
    expect(repairMDX(input)).toBe('<Score label="My Label" value="10" />');
  });

  test('fixes unquoted attributes if simple', () => {
    const input = '<Score value=10 band=High />';
    expect(repairMDX(input)).toBe('<Score value="10" band="High" />');
  });

  test('auto-closes tags', () => {
    // The repair logic appends /> if original ended with />, or > if original ended with >.
    // It doesn't force auto-close unless we explicitly programmed it to, relying on the map replacer.
    // Let's check behavior:
    const input = '<Score value={10}>';
    // This will match, extract attrs.
    // "wasSelfClosing" = false.
    // Returns <Score ... >
    expect(repairMDX(input)).toBe('<Score value="10">'); // Keeps open if open

    const selfClosing = '<score value={10} />';
    expect(repairMDX(selfClosing)).toBe('<Score value="10" />');
  });

  test('escapes unknown tags', () => {
    const input = 'Use the <unknown> tag.';
    expect(repairMDX(input)).toBe('Use the &lt;unknown&gt; tag.');
  });

  test('preserves nested valid markdown structures', () => {
    const input = '# Heading\n\n<Preamble title="Foo" />\n\nSome text.';
    expect(repairMDX(input)).toBe('# Heading\n\n<Preamble title="Foo" />\n\nSome text.');
  });

  test('handles malformed props from LLM', () => {
    const input = '<Score label="Test" value=95 variant=\'ring\' />';
    expect(repairMDX(input)).toBe('<Score label="Test" value="95" variant="ring" />');
  });
});
