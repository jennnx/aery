import { toPascalFromKebab } from '@aery/ui/components/blocks/names';
import z from 'zod';
import type { BlockSpec, ResultPlan } from './types';
import { BlockSpecSchema } from './types';

// Types are imported from ./types

type FenceState = {
  marker: '`' | '~';
  length: number;
} | null;

function normalizeComponentTag(identifier: string): string {
  // Kebab-case only per schema; delegate to centralized map
  return toPascalFromKebab(identifier);
}

function isSafeStringForAttribute(value: string): boolean {
  if (value.includes('\n') || value.includes('\r')) {
    return false;
  }
  return !/[<>{}`&"]/u.test(value);
}

export function sanitizeMarkdownForMDX(md: string): string {
  const normalized = md.replace(/\r\n?/g, '\n');
  const lines = normalized.split('\n');
  let fenceState: FenceState = null;
  const sanitized: string[] = [];

  for (const line of lines) {
    const trimmed = line.trimStart();
    const fenceMatch = trimmed.match(/^(`{3,}|~{3,})/);
    if (fenceMatch) {
      const rawMarker = fenceMatch[1];
      if (!rawMarker) {
        sanitized.push(line);
        continue;
      }
      const markerChar = rawMarker[0] as '`' | '~';
      const markerLength = rawMarker.length;
      if (fenceState && fenceState.marker === markerChar && markerLength >= fenceState.length) {
        fenceState = null;
      } else if (!fenceState) {
        fenceState = { marker: markerChar, length: markerLength };
      }
      sanitized.push(line);
      continue;
    }

    if (fenceState) {
      sanitized.push(line);
      continue;
    }

    if (line.includes('<')) {
      sanitized.push(line.replace(/</g, '&lt;'));
      continue;
    }

    sanitized.push(line);
  }

  return sanitized.join('\n');
}

function serializePropValue(value: unknown): string {
  if (typeof value === 'string') {
    if (!isSafeStringForAttribute(value)) {
      return `{${JSON.stringify(value)}}`;
    }
    // Escape inner double quotes minimally (should already be safe)
    const escaped = value.replace(/"/g, '&quot;');
    return `"${escaped}"`;
  }
  if (typeof value === 'number' || typeof value === 'boolean') {
    return `{${String(value)}}`;
  }
  // For arrays/objects (should be rare in our blocks), JSON-stringify inside braces
  return `{${JSON.stringify(value)}}`;
}

function serializeProps(props: Record<string, unknown> | undefined): string {
  if (!props) return '';
  // Exclude children from attributes
  const entries = Object.entries(props).filter(([k, v]) => v !== undefined && k !== 'children');
  if (entries.length === 0) return '';
  return ` ${entries.map(([k, v]) => `${k}=${serializePropValue(v)}`).join(' ')}`;
}

function renderBlockToMDX(spec: BlockSpec): string {
  // Accept both kebab-case registry name or PascalCase componentName in plan
  const tag = normalizeComponentTag(spec.component);
  const propsStr = serializeProps(spec.props);

  // If there are structured children blocks, render recursively inside
  const ChildrenSchema = z.object({ children: z.array(BlockSpecSchema) });
  const ch = ChildrenSchema.safeParse(spec.props);
  if (ch.success && ch.data.children.length > 0) {
    const childMDX = ch.data.children.map(renderBlockToMDX).join('\n');
    return `<${tag}${propsStr}>\n${childMDX}\n</${tag}>`;
  }

  // Self-closing when no children
  return `<${tag}${propsStr} />`;
}

export function assembleMdxFromPlan(plan: ResultPlan): string {
  const lines = sanitizeMarkdownForMDX(plan.md).split('\n');
  const out: string[] = [];

  for (const line of lines) {
    // Check if this is a standalone placeholder line (correct format)
    const standaloneMatch = line.match(/^\s*\[\[BLOCK:([A-Za-z0-9_-]{1,40})\]\]\s*$/);

    if (standaloneMatch?.[1]) {
      const id = standaloneMatch[1];
      const spec = plan.blocks[id];
      if (spec) {
        out.push(renderBlockToMDX(spec));
      } else {
        // Warn about missing block spec
        console.warn(`[assembleMdxFromPlan] Missing block spec for placeholder: [[BLOCK:${id}]]`);
      }
      // Don't push the placeholder to output (whether spec exists or not)
      continue;
    }

    // Check for inline/malformed placeholders (not on their own line)
    const inlineMatches = line.match(/\[\[BLOCK:([A-Za-z0-9_-]{1,40})\]\]/g);
    if (inlineMatches) {
      // Found malformed placeholder(s) - remove them and warn
      for (const match of inlineMatches) {
        const idMatch = match.match(/\[\[BLOCK:([A-Za-z0-9_-]{1,40})\]\]/);
        if (idMatch?.[1]) {
          console.warn(
            `[assembleMdxFromPlan] Removing malformed inline placeholder: ${match}. ` +
              `Placeholders must be on their own line.`
          );
        }
      }
      // Remove all [[BLOCK:...]] patterns from this line
      const cleaned = line.replace(/\[\[BLOCK:[A-Za-z0-9_-]{1,40}\]\]/g, '').trim();
      // Only push if there's content left after removing placeholders
      if (cleaned) {
        out.push(cleaned);
      }
      continue;
    }

    // Regular line - keep as-is
    out.push(line);
  }

  return out.join('\n').trim();
}

export default assembleMdxFromPlan;
