import type { BlockManual, PropSpec } from './registry';
import { registry } from './registry';

/**
 * Helper: Format a single prop specification in compact, readable format
 */
function formatPropCompact(propName: string, spec: PropSpec): string {
  const parts: string[] = [];

  // Build type string
  let typeStr: string = spec.type === 'enum' ? 'string' : spec.type;

  // Add enum values if present
  if (spec.type === 'enum' && spec.enumValues && spec.enumValues.length > 0) {
    const enumStr = spec.enumValues.map(v => `"${v}"`).join(',');
    typeStr = `enum[${enumStr}]`;
  }

  // Build required/optional string with defaults
  const requiredStr = spec.required ? 'required' : 'optional';
  let constraintStr = requiredStr;

  // Add range for numbers
  if (spec.range) {
    constraintStr += `, range: ${spec.range}`;
  }

  // Add default value
  if (spec.default !== undefined) {
    const defaultStr =
      typeof spec.default === 'string' ? `"${spec.default}"` : String(spec.default);
    constraintStr += `, default: ${defaultStr}`;
  }

  // Build the prop line
  parts.push(`  • ${propName}: ${typeStr} (${constraintStr})`);

  // Description on next line, indented
  parts.push(`    ${spec.description}`);

  // Add enum note if it's an enum (reminder about case-sensitivity)
  if (spec.type === 'enum' && spec.enumValues && spec.enumValues.length > 0) {
    parts.push(`    Note: Case-sensitive - use exact values shown above`);
  }

  // Additional notes
  if (spec.notes) {
    parts.push(`    ${spec.notes}`);
  }

  return parts.join('\n');
}

/**
 * Helper: Format all props for a block in compact format
 */
function formatPropsCompact(props: Record<string, PropSpec>): string {
  const propEntries = Object.entries(props).map(([name, spec]) => formatPropCompact(name, spec));

  return propEntries.join('\n\n');
}

/**
 * Helper: Format MDX syntax rules with examples
 */
function buildSyntaxSection(): string {
  return `
<syntax>
ZERO AMBIGUITY RULES (JSON Plan):
1. Component identifier MUST be kebab-case (e.g., "snapshot", "score-group", "cta").
2. Output shape: { "md": string, "blocks": Record<id, BlockSpec> }.
3. BlockSpec: { "component": kebab-case string, "props": object }.
4. Insert placeholders exactly as [[BLOCK:my_id]] on their own line in "md".
5. Do NOT output MDX. Do NOT include code fences. Return JSON only.
6. Do NOT place placeholders inside code fences or within props.richText.

Example placeholder usage in md:

[[BLOCK:intro_card]]

Example BlockSpec (for snapshot):
{
  "component": "snapshot",
  "props": { "title": "TL;DR", "badge": "Key Findings", "richText": "- Point A\\n- Point B" }
}
</syntax>
`.trim();
}

/**
 * Helper: Format usage guidelines
 */
function buildUsageGuidelines(): string {
  return `
<usage_guidelines>
Write your result primarily in semantic Markdown (headings, paragraphs, lists, etc.) in "md".

When you need a visual block, insert a placeholder line and define a corresponding BlockSpec in "blocks".
- Use only kebab-case component names listed below.
- Provide props required by that component. If a component expects a markdown body, put it in props.richText (Markdown only).
- For container components, include props.children as an array of BlockSpecs.

Do not invent URLs or images. Use only those provided in the links/images sections of the system prompt.
</usage_guidelines>
`.trim();
}

/**
 * Helper: Format a single block's documentation in compact, readable format
 */
function buildBlockDocumentation(manual: BlockManual): string {
  const propsText = formatPropsCompact(manual.props);
  const acceptsChildrenText = manual.acceptsChildren ? 'Yes' : 'No';

  return `
═══════════════════════════════════════════════════════════════
${manual.name}  (use as "component" value)
═══════════════════════════════════════════════════════════════
${manual.oneLiner}

${manual.description}

Props:
${propsText}

Accepts children: ${acceptsChildrenText}

Example:
  ${manual.example}

`.trim();
}

/**
 * Helper: Build the introduction section
 */
function buildIntroduction(blockCount: number): string {
  return `
<blocks_guide>
<critical_instruction>
Return ONLY a valid JSON object matching the output contract. Do NOT return MDX.
All component identifiers MUST be in kebab-case. Examples below use kebab-case.
</critical_instruction>

<introduction>
Blocks are custom UI elements. You author a JSON plan; the renderer will translate to MDX at runtime.
Keep most content in "md" (Markdown). Use blocks sparingly to enhance presentation.
Total blocks available: ${blockCount}.
</introduction>
`.trim();
}

/**
 * Helper: Build all available blocks documentation
 */
function buildAvailableBlocks(blocks: Array<{ name: string; manual: BlockManual }>): string {
  // Join blocks with extra whitespace for clear separation
  const blockDocs = blocks.map(({ manual }) => buildBlockDocumentation(manual)).join('\n\n\n');

  return `
<available_blocks>
${blockDocs}
</available_blocks>
`.trim();
}

/**
 * Composes helper text for the LLM runtime prompt describing available blocks.
 *
 * @param disallowedBlocks - Array of block names to exclude from the guide
 * @returns Formatted guide text for the LLM, or empty string if no blocks available
 */
export function composeBlockHelperText(
  disallowedBlocks: Array<keyof typeof registry> = []
): string {
  // Build list of available blocks
  const availableBlocks: Array<{ name: string; manual: BlockManual }> = [];
  const disallowedSet = new Set(disallowedBlocks);

  for (const [blockName, module] of Object.entries(registry)) {
    // Skip if explicitly disallowed
    if (disallowedSet.has(blockName as keyof typeof registry)) {
      continue;
    }

    // Skip if manual is missing or malformed
    if (!module.manual || typeof module.manual !== 'object') {
      continue;
    }

    const { manual } = module;

    // Validate manual has required fields
    if (
      !manual.name ||
      !manual.componentName ||
      !manual.oneLiner ||
      !manual.description ||
      !manual.props ||
      !manual.visual ||
      !manual.example
    ) {
      continue;
    }

    availableBlocks.push({ name: blockName, manual });
  }

  // If no blocks available, return empty string
  if (availableBlocks.length === 0) {
    return '';
  }

  // Compose the complete guide using template composition
  return `
${buildIntroduction(availableBlocks.length)}

${buildSyntaxSection()}

${buildUsageGuidelines()}

${buildAvailableBlocks(availableBlocks)}

</blocks_guide>
`.trim();
}
