export function formatJsonPath(
  segments: ReadonlyArray<string | number>,
): string {
  if (segments.length === 0) return "$";
  let path = "$";
  for (const segment of segments) {
    if (typeof segment === "number") {
      path += `[${segment}]`;
      continue;
    }
    // Use dot notation for valid identifiers; otherwise bracket notation with quotes and escaping
    const isIdentifier = /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(segment);
    if (isIdentifier) {
      path += `.${segment}`;
    } else {
      const escaped = segment.replace(/\\/g, "\\\\").replace(/'/g, "\\'");
      path += `['${escaped}']`;
    }
  }
  return path;
}
