import type { BlockManual, PropSpec } from './registry';
import { registry } from './registry';

type SerializedProp = {
  name: string;
  type: PropSpec['type'];
  required: boolean;
  description: string;
  enumValues?: string[];
  default?: string | number | boolean;
  range?: string;
  notes?: string;
};

type SerializedBlock = {
  summary: string;
  description: string;
  visual: string;
  acceptsChildren: boolean;
  props: SerializedProp[];
  example: string;
};

function serializeProp(name: string, spec: PropSpec): SerializedProp {
  const serialized: SerializedProp = {
    name,
    type: spec.type,
    required: spec.required,
    description: spec.description,
  };

  if (spec.type === 'enum' && spec.enumValues?.length) {
    serialized.enumValues = spec.enumValues;
  }
  if (spec.default !== undefined) {
    serialized.default = spec.default;
  }
  if (spec.range) {
    serialized.range = spec.range;
  }
  if (spec.notes) {
    serialized.notes = spec.notes;
  }

  return serialized;
}

function serializeManual(manual: BlockManual): SerializedBlock {
  const props = Object.entries(manual.props).map(([name, spec]) => serializeProp(name, spec));

  return {
    summary: manual.oneLiner,
    description: manual.description,
    visual: manual.visual,
    acceptsChildren: manual.acceptsChildren,
    props,
    example: manual.example,
  };
}

/**
 * Composes helper text for the LLM runtime prompt describing available blocks.
 *
 * @param disallowedBlocks - Array of block names to exclude from the guide
 * @returns JSON string with instructions + block catalog, or empty string if none
 */
export function composeBlockHelperText(
  disallowedBlocks: Array<keyof typeof registry> = []
): string {
  const disallowedSet = new Set(disallowedBlocks);
  const blocks: Record<string, SerializedBlock> = {};

  for (const [blockName, module] of Object.entries(registry)) {
    if (disallowedSet.has(blockName as keyof typeof registry)) {
      continue;
    }
    if (!module.manual || typeof module.manual !== 'object') {
      continue;
    }

    const manual = module.manual;
    if (
      !manual.name ||
      !manual.oneLiner ||
      !manual.description ||
      !manual.props ||
      !manual.example
    ) {
      continue;
    }

    blocks[blockName] = serializeManual(manual);
  }

  if (Object.keys(blocks).length === 0) {
    return '';
  }

  const instructions = [
    'BLOCK INSTRUCTIONS (read carefully):',
    '1. Insert placeholders exactly as [[BLOCK:id]] on their own line with nothing else. IDs must match /^[A-Za-z0-9_-]{1,40}$/ and every placeholder must have a matching entry in the blocks JSON map.',
    '2. The blocks map is a JSON object: { "<placeholderId>": { "component": "<kebab-case name>", "props": { ... } } }. Component names MUST come from the catalog below.',
    '3. Malformed placeholders or missing specs will break rendering—double-check IDs and JSON validity.',
    '4. REQUIRED ORDER (unless custom instructions override it): start markdown with [[BLOCK:preamble]]; follow with either bullet-summary, paragraph-summary, or product-pick; then write the rest in semantic Markdown, sprinkling blocks roughly every 2-3 paragraphs; end with a CTA when action is expected. You may keep markdown directly adjacent to placeholders—blank lines are optional.',
    '5. Guardrails: do not invent new components, provide every required prop, include props.children when a block accepts children, and ensure the final JSON parses (escape quotes, keep double quotes on keys/strings).',
    'Helpful examples:',
    'Markdown: [[BLOCK:preamble]]\\n## Heading\\n[[BLOCK:summary-1]]',
    'Blocks JSON: { "summary-1": { "component": "bullet-summary", "props": { "title": "Key Findings", "content": ["Point A","Point B"] } } }',
    '',
    'BLOCK CATALOG (JSON shape for each component):',
  ].join('\n');

  const catalog = JSON.stringify(blocks, null, 2);

  return `${instructions}\n${catalog}`;
}
