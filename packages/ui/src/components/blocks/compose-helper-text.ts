import type { BlockManual } from './registry';
import { registry } from './registry';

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
      !manual.api ||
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

  // Compose the guide
  const sections: string[] = [];

  // 1. Introduction
  sections.push('<blocks_guide>');
  sections.push('<critical_instruction>');
  sections.push('Return your ENTIRE answer as a valid MDX string.');
  sections.push('MDX is JSX (React components) embedded in Markdown.');
  sections.push('</critical_instruction>');
  sections.push('');
  sections.push('<introduction>');
  sections.push('Blocks are custom MDX components for specialized UI elements.');
  sections.push(
    'MDX is a superset of Markdown - you can and should use regular Markdown for the majority of your content.'
  );
  sections.push(`Total blocks available: ${availableBlocks.length}.`);
  sections.push('</introduction>');
  sections.push('');

  // 2. Syntax
  sections.push('<syntax>');
  sections.push('Basic MDX component syntax:');
  sections.push('<BlockName prop1="value" prop2={numericValue}>');
  sections.push('Optional child content');
  sections.push('</BlockName>');
  sections.push('');
  sections.push('Self-closing:');
  sections.push('<BlockName prop1="value" prop2={numericValue} />');
  sections.push('</syntax>');
  sections.push('');

  // 3. Usage guidelines
  sections.push('<usage_guidelines>');
  sections.push(
    'Write your result primarily in semantic Markdown (headings, paragraphs, lists, etc.).'
  );
  sections.push('');
  sections.push(
    'For any blocks that allow URLs or Images, do NOT enter arbitrary URLs, as they may be broken. Only include URLs or Image URLs that you have been given explicitly either in the system instructions or the user message.'
  );
  sections.push('');
  sections.push('Required structure:');
  sections.push('1. Start with <Preamble> (title, optional subtitle/eyebrow)');
  sections.push('2. Follow with either:');
  sections.push('   - <ProductPick> if recommending a specific product/solution');
  sections.push('   - <Snapshot> for an executive summary or TL;DR');
  sections.push('3. Write the main content using semantic Markdown');
  sections.push('4. Sprinkle in custom blocks SPARINGLY when needed for specialized UI');
  sections.push(
    '5. If it makes sense to include CTAs in the response, use <Cta ...> to render a button.'
  );
  sections.push('');
  sections.push("Don't overuse blocks - let Markdown do the heavy lifting.");
  sections.push("Each block's description below explains when and how to use it.");
  sections.push('</usage_guidelines>');
  sections.push('');

  // 4. Available blocks
  sections.push('<available_blocks>');
  for (const { name, manual } of availableBlocks) {
    sections.push(`<block name="${name}">`);
    sections.push(`  <one_liner>${manual.oneLiner}</one_liner>`);
    sections.push(`  <description>${manual.description}</description>`);
    sections.push(`  <api>${manual.api}</api>`);
    sections.push(`  <visual>${manual.visual}</visual>`);
    sections.push(`  <example>${manual.example}</example>`);
    sections.push('</block>');
    sections.push('');
  }
  sections.push('</available_blocks>');
  sections.push('</blocks_guide>');

  return sections.join('\n');
}
