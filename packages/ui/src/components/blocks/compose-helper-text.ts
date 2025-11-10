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

  // Format array type (for children props)
  if (spec.type === 'array') {
    typeStr = 'array<BlockSpec>';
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
  return `<blocks_syntax>
Every "Block" you want to render has two parts: a placeholder in the markdown, and a corresponding BlockSpec in the \`blocks\` section of the JSON.
This section will go over the syntax you will use.

<placeholder_syntax>
- In your markdown, you will use placeholders to indicate where you want to render a block.
- Placeholders take on the following form: [[BLOCK:my_id]].
- Placeholders must be on their own line, with nothing else on the line.
- The id is a string you will make up, but it must match the following regex: /^[A-Za-z0-9_-]{1,40}$/.
- Every Placeholder MUST have a corresponding BlockSpec in the \`blocks\` section of the JSON.

Example placeholder usage in md:
\`\`\`markdown
## Some content here

[[BLOCK:summary-1]]

Lorem ipsum 
\`\`\`

In this case, the id is "summary-1".
</placeholder_syntax>

<blockspec_syntax>
- Along with your markdown, you will be required to provide a \`blocks\` record as part of your response. 
- The \`blocks\` record is a mapping from placeholder ids to BlockSpecs.
- The component identifier must be in kebab-case, and should ONLY pull from the list of components below.
- Ensure you provide all necessary props for the component.

Example blocks object (for bullet-summary):
\`\`\`json
{ "md": ...some content here...,
  "blocks": {
    "summary-1": {
      "component": "bullet-summary",
      "props": { "title": "Your executive summary", "badge": "Key Findings", "content": ["Point A", "Point B", "Point C"] }
    }
  }
}
\`\`\`
</blockspec_syntax>
</blocks_syntax>`;
}

/**
 * Helper: Format usage guidelines
 */
function buildUsageGuidelines(): string {
  return `<usage_guidelines>
Write your result primarily in semantic Markdown (headings, paragraphs, lists, etc.), but blocks should be used to enhance the report's readability and visual appeal.

START RULE:
Your markdown string MUST start with a Preamble block placeholder on its own line.
The Preamble component automatically renders the title as a large heading, so never include a manual heading before or with it.

CORRECT Pattern:
\`\`\`markdown
[[BLOCK:preamble]]

[[BLOCK:summary]]

Your first paragraph starts here...
\`\`\`

INCORRECT Patterns - DO NOT DO THESE:

❌ Bad Pattern 1: Manual heading + Preamble
\`\`\`markdown
# My Title

[[BLOCK:preamble]]
\`\`\`
Why wrong: Double heading - Preamble renders its own heading.

❌ Bad Pattern 2: Heading mixed with placeholder
\`\`\`markdown
# [[BLOCK:preamble]]
\`\`\`
Why wrong: Placeholders MUST be on their own line with nothing else.

❌ Bad Pattern 3: Starting with manual heading instead of Preamble
\`\`\`markdown
# My Title

Your first paragraph...
\`\`\`
Why wrong: Missing required Preamble block entirely.

Recommended Structure:
1. ALWAYS start your markdown with [[BLOCK:preamble]] on its own line (REQUIRED)
2. Follow immediately with either:
  - [[BLOCK:summary]] using bullet-summary component for an executive summary or TLDR as a bulleted list
  - [[BLOCK:summary]] using paragraph-summary component for an executive summary or TLDR as a paragraph
  - [[BLOCK:pick]] using product-pick component if recommending a specific product/solution
3. Write the "main content" using semantic Markdown (##, ###, paragraphs, lists)
4. Sprinkle in custom blocks sparingly when needed for specialized UI (e.g., [[BLOCK:highlight]], [[BLOCK:kpi-group]])
5. End with [[BLOCK:cta]] blocks if CTAs are appropriate

As a general rule of thumb, within the "main content", one block for every 2-3 paragraphs of markdown is a good balance.
For an average report, you would likely end up with the Preamble, One of [ProductPick, BulletSummary, ParagraphSummary], a CTA, and perhaps 1 or 2 additional blocks.
</usage_guidelines>`;
}

/**
 * Helper: Format a single block's documentation in compact, readable format
 */
function buildBlockDocumentation(manual: BlockManual): string {
  const propsText = formatPropsCompact(manual.props);

  // Clarify children concept: children array
  let childrenNote = '';
  if (manual.acceptsChildren) {
    const hasChildrenProp = 'children' in manual.props;

    if (hasChildrenProp) {
      childrenNote =
        'Accepts children: Yes (via children prop - JSON array of BlockSpec objects in the plan)';
    } else {
      childrenNote = 'Accepts children: Yes';
    }
  } else {
    childrenNote = 'Accepts children: No';
  }

  return `═══════════════════════════════════════════════════════════════
${manual.name}  (use as "component" value)
═══════════════════════════════════════════════════════════════
${manual.oneLiner}

${manual.description}

Props:
${propsText}

${childrenNote}

Example:
  ${manual.example}`;
}

/**
 * Helper: Build the introduction section
 */
function buildIntroduction(blockCount: number): string {
  return `<blocks_intro>
Blocks are custom UI elements that you can sprinkle into your markdown.
You author a placeholder into your markdown, and accompany it with a JSON plan.
At runtime, the renderer will then replace your placeholders with the appropriate components.

Use blocks sparingly, let Markdown do the heavy lifting.

Total blocks available: ${blockCount}.
</blocks_intro>`;
}

/**
 * Helper: Build all available blocks documentation
 */
function buildAvailableBlocks(blocks: Array<{ name: string; manual: BlockManual }>): string {
  // Join blocks with extra whitespace for clear separation
  const blockDocs = blocks.map(({ manual }) => buildBlockDocumentation(manual)).join('\n\n\n');

  return `<available_blocks>
${blockDocs}
</available_blocks>`;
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
  const intro = buildIntroduction(availableBlocks.length);
  const syntax = buildSyntaxSection();
  const usage = buildUsageGuidelines();
  const blocks = buildAvailableBlocks(availableBlocks);

  // Helper to indent lines (preserve empty lines)
  const indentLines = (text: string): string => {
    return text
      .split('\n')
      .map(line => (line.trim() === '' ? '' : `  ${line}`))
      .join('\n');
  };

  // Indent all sections so they're properly nested within <blocks_reference>
  return `
${indentLines(intro)}

${indentLines(syntax)}

${indentLines(usage)}

${indentLines(blocks)}
`.trim();
}
