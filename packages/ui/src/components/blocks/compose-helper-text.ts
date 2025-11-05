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
CRITICAL RULES:
1. Component names MUST use PascalCase (e.g., <Score>, <ScoreGroup>, <Preamble>)
2. Prop names MUST use camelCase (e.g., label, value, variant)
3. String props use double quotes: label="Content Quality"
4. Number props use curly braces: value={72}
5. Enum props use quoted strings (case-sensitive): band="Medium"
6. Boolean props use curly braces: disabled={true}

Basic component syntax:
<ComponentName prop1="value" prop2={numericValue}>
  Optional child content
</ComponentName>

Self-closing (no children):
<ComponentName prop1="value" prop2={numericValue} />

ANTI-PATTERNS (DO NOT DO):
❌ <score> - Wrong case (use <Score>)
❌ band="medium" - Wrong case for enum (use band="Medium")
❌ value="72" - String instead of number (use value={72})
❌ variant="medium" - Hallucinated value not in enum
❌ <Score Label="..." Value={...}> - Props must be camelCase
</syntax>
`.trim();
}

/**
 * Helper: Format usage guidelines
 */
function buildUsageGuidelines(): string {
  return `
<usage_guidelines>
Write your result primarily in semantic Markdown (headings, paragraphs, lists, etc.).

For any blocks that allow URLs or Images, do NOT enter arbitrary URLs, as they may be broken. 
Only include URLs or Image URLs that you have been given explicitly either in the system 
instructions or the user message.

Required structure:
1. Start with <Preamble> (title, optional subtitle/eyebrow)
2. Follow with either:
   - <ProductPick> if recommending a specific product/solution
   - <SnapShot> for an executive summary or TL;DR
3. Write the main content using semantic Markdown
4. Sprinkle in custom blocks SPARINGLY when needed for specialized UI
5. If it makes sense to include CTAs in the response, use <Cta> to render a button

Don't overuse blocks - let Markdown do the heavy lifting.
Each block's description below explains when and how to use it.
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
${manual.componentName}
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
Return your ENTIRE answer as a valid MDX string.
MDX is JSX (React components) embedded in Markdown.
You MUST follow the exact prop names, types, and enum values specified in each block's JSON schema.
DO NOT hallucinate prop values that are not explicitly listed in the enum arrays.
</critical_instruction>

<introduction>
Blocks are custom MDX components for specialized UI elements.
MDX is a superset of Markdown - you can and should use regular Markdown for the majority of your content.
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
