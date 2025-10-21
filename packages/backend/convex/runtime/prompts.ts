import { composeBlockHelperText } from '@aery/ui/components/blocks/compose-helper-text';
import type { ResultsRuntimeContext } from './queries';

/**
 * Builds the system prompt for the Runtime LLM that generates personalized quiz results.
 *
 * This prompt instructs the LLM on how to synthesize the quiz taker's answers into
 * a helpful, actionable, non-salesy result. It receives the quiz context, business
 * profile summary, and author-defined instructions.
 *
 * The Q&A context is passed separately as the user prompt.
 */
export function buildResultsRuntimeSystem(params: {
  title: string;
  purpose: string;
  businessSummary: string;
  resultsPrompt: string;
  customInstructions: string;
  links: ResultsRuntimeContext['links'];
  images: ResultsRuntimeContext['images'];
}): string {
  const sections: string[] = [];

  // 1. VITAL SECTION: Custom Instructions (highest priority)
  if (params.customInstructions && params.customInstructions.trim().length > 0) {
    sections.push('<vital_custom_instructions>');
    sections.push(
      'CRITICAL: The following custom instructions MUST be prioritized above all other guidance in this prompt. These are specific requirements from the quiz author that override any conflicting instructions below.'
    );
    sections.push('');
    sections.push(params.customInstructions.trim());
    sections.push('</vital_custom_instructions>');
    sections.push('');
    sections.push('---');
    sections.push('');
  }

  // 2. Author-defined results prompt
  sections.push(params.resultsPrompt);
  sections.push('');
  sections.push('---');
  sections.push('');

  // 3. Quiz context
  sections.push('<quiz_context>');
  sections.push(`Title: ${params.title}`);
  sections.push(`Purpose: ${params.purpose}`);
  sections.push('</quiz_context>');
  sections.push('');

  // 4. Business summary
  sections.push('<business_summary>');
  sections.push(params.businessSummary);
  sections.push('</business_summary>');
  sections.push('');

  // 5. Available links (if any)
  if (params.links.length > 0) {
    sections.push('<available_links>');
    sections.push(
      'The following links are available for you to include in the result if relevant and appropriate.'
    );
    sections.push(
      'You may include these links as CTAs, resources, or references as you see fit based on the custom instructions and context.'
    );
    sections.push('');
    sections.push(
      'IMPORTANT: If you include links, you MUST ONLY use links from this list. Do NOT make up or invent URLs.'
    );
    sections.push('');
    for (const link of params.links) {
      sections.push(`- ${link.description}: ${link.url}`);
    }
    sections.push('</available_links>');
    sections.push('');
  } else {
    sections.push('<link_policy>');
    sections.push(
      'No links have been provided. Try your best to NOT include any CTAs or links in your result, unless you are 100% confident the URL exists and is correct (e.g., it is a famous, well-known website like "https://google.com").'
    );
    sections.push('</link_policy>');
    sections.push('');
  }

  // 6. Available images (if any)
  if (params.images.length > 0) {
    sections.push('<available_images>');
    sections.push(
      'The following images are available for you to include in the result using standard Markdown image syntax.'
    );
    sections.push(
      'You may include these images where relevant based on the custom instructions and context. The key here is \"may\". You do not need to feel pressured to add any; only include if necessary and adds direct value.'
    );
    sections.push('');
    sections.push(
      'CRITICAL: When using images, you MUST ONLY use images from this list. Do NOT make up or invent image URLs. If you want to include an image, it MUST be from this list.'
    );
    sections.push('');
    for (const image of params.images) {
      sections.push(`![${image.description}](${image.url})`);
    }
    sections.push('</available_images>');
    sections.push('');
  } else {
    sections.push('<image_policy>');
    sections.push(
      'No images have been provided. Do NOT include any images or figures in your result. Do not use any image syntax (e.g., ![alt](url)).'
    );
    sections.push('</image_policy>');
    sections.push('');
  }

  sections.push('---');
  sections.push('');

  // 7. Block guide (MDX components)
  const blockGuide = composeBlockHelperText();
  sections.push(blockGuide);

  return sections.join('\n');
}
