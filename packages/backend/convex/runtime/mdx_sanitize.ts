// Tiny sanitizer for inserting Markdown richText as MDX children safely.
// Focused on preventing accidental component/HTML injection and premature closing tags.
// Assumes the LLM generally behaves; this is a pragmatic guard, not a full parser.
export function sanitizeRichTextForMDXChildren(
  raw: string,
  options?: {
    componentName?: string; // e.g., "SnapShot"
    removePlaceholders?: boolean; // remove lines like [[BLOCK:id]]
  }
): string {
  const componentName = options?.componentName ?? 'SnapShot';
  const removePlaceholders = options?.removePlaceholders ?? true;

  // 1) Normalize line endings to \n
  let text = raw.replace(/\r\n?/g, '\n');

  // 2) Disallow literal closing tag for the component to prevent early close
  //    </SnapShot>  -> </ SnapShot>
  const closingTagPattern = new RegExp(String.raw`<\/\s*${componentName}\s*>`, 'gi');
  text = text.replace(closingTagPattern, _m => `</ ${componentName}>`);

  // 3) Escape leading `<Component`-like lines to avoid accidental JSX injection
  //    Example: "<Score value=..." -> "&lt;Score value=..."
  const lines = text.split('\n').map(line => {
    if (/^<\s*[A-Z][A-Za-z0-9]*/.test(line)) {
      return line.replace(/^</, '&lt;');
    }
    return line;
  });
  text = lines.join('\n');

  // 4) Optionally remove standalone placeholder lines like [[BLOCK:foo]]
  if (removePlaceholders) {
    text = text
      .split('\n')
      .filter(line => !/^\s*\[\[BLOCK:[A-Za-z0-9_-]{1,40}\]\]\s*$/.test(line))
      .join('\n');
  }

  // 5) Trim trailing whitespace noise (keep newlines intact)
  return text.replace(/[ \t]+\n/g, '\n').trim();
}

export default sanitizeRichTextForMDXChildren;
