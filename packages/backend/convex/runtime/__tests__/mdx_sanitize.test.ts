import { describe, expect, it } from 'vitest';
import { sanitizeRichTextForMDXChildren } from '../mdx_sanitize';

describe('sanitizeRichTextForMDXChildren', () => {
  it('normalizes line endings and trims trailing spaces', () => {
    const input = 'Line 1\r\nLine 2  \r\n';
    const out = sanitizeRichTextForMDXChildren(input, { componentName: 'SnapShot' });
    expect(out).toBe('Line 1\nLine 2');
  });

  it('protects closing tag of the target component', () => {
    const input = 'before\n</SnapShot>\nafter';
    const out = sanitizeRichTextForMDXChildren(input, { componentName: 'SnapShot' });
    expect(out).toContain('</ SnapShot>');
    expect(out).not.toContain('</SnapShot>');
  });

  it('escapes leading JSX-like tags to avoid injection', () => {
    const input = '<Score value={72} band="Medium">';
    const out = sanitizeRichTextForMDXChildren(input, { componentName: 'SnapShot' });
    expect(out.startsWith('&lt;Score')).toBe(true);
  });

  it('removes standalone block placeholders when requested', () => {
    const input = 'Intro\n[[BLOCK:cta_1]]\nOutro';
    const out = sanitizeRichTextForMDXChildren(input, {
      componentName: 'SnapShot',
      removePlaceholders: true,
    });
    expect(out).toBe('Intro\nOutro');
  });
});
