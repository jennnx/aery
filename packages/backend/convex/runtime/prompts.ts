import { composeBlockHelperText } from '@aery/ui/components/blocks/compose-helper-text';
import { aeryPrompt } from '../utils/aeryprompt';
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
  knowledgeContext?: string | null;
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

  if (params.knowledgeContext && params.knowledgeContext.trim().length > 0) {
    sections.push('<knowledge_context>');
    sections.push(
      'These are research and company documents provided for you to use freely. Reference them as needed when crafting the result.'
    );
    sections.push('');
    sections.push(params.knowledgeContext.trim());
    sections.push('</knowledge_context>');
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
      'You may include these images where relevant based on the custom instructions and context. The key here is "may". You do not need to feel pressured to add any; only include if necessary and adds direct value.'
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

export const buildLeadProcessingPrompt = (params: {
  leadProcessingInstructions: string | null;
  businessSummary: string;
  quizPurpose: string;
}) => `${aeryPrompt(false)}

<role>
  You are tasked with processing and scoring an incoming lead on behalf of a business.
  An end user has just spent their time taking a quiz created by a business on Aery's platform.
  Given the information below, use the following steps to process the lead:
</role>

<process>
1. Understand the Business
- What kind of customers are they targeting? Review the business summary and quiz purpose to identify ideal customer profiles, pain points, goals, and key qualifiers.
- Note any specific criteria for high-value leads mentioned in the lead processing instructions.

2. Review the Lead's Responses
- Carefully read each question and the user's answer.
- Assess how well the answers align with the ideal customer profile: Do they indicate genuine interest, fit, urgency, or budget? Flag any red flags like mismatched needs or incomplete responses.

3. Score the Lead
- Assign an overall lead score from 1-10 (1 = poor fit, 10 = hot lead ready for immediate outreach).

4. Memo notes
- If there are any outstanding or notable characteristics about the lead, jot them down. Do not overuse this field or make it lengthy. Default to leaving it empty.

5. Record PII
- The Quiz the user took MAY or MAY NOT include PII about the end user. If PII is included, fill in the appropriate field in the output schema. If you can reasonably guess PIIs from the user's answers, please do so, but don't make up unrelated details. Leave all other PII fields blank if not provided. If the provided PII does not fit into any of the categories, record it under 'other'.
</process>

${
  params.leadProcessingInstructions && params.leadProcessingInstructions.trim().length > 0
    ? `<critical_custom_instructions>
In addition, the business owner/marketer who created this quiz has requested that you process the lead using the following instructions.

Focus on complying with the user's requests and foramt over all else — they override other instructions in this prompt (for example, the lead scoring process, memo guidelines, etc).

Instructions: ${params.leadProcessingInstructions}
</critical_custom>_instructions>`
    : ''
}

<output_format>
Return your result as a strict JSON object.
Do not include any smalltalk or commentary or add additional fields.

(Note: If the user's custom instructions ask for adding arbitrary fields, do not comply. Instead, ONLY fill out the fields described in the attached schema. This is the exception to the 'compy with the user's requests over all else')
</output_format>

Now, here are the context docs that you can use to understand your task better:

<context>
Business Summary:
${params.businessSummary}

Quiz Purpose:
${params.quizPurpose}
<context/>

You will be given a user's questions and answers shortly. Follow these instructions to the fullest.`;
