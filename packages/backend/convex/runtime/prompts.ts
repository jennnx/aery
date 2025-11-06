import { composeBlockHelperText } from '@aery/ui/components/blocks/compose-helper-text';
import type { ResultsRuntimeContext } from './queries';

// --- Helper functions for prompt sections ---

function getCustomInstructionsSection(customInstructions: string) {
  if (customInstructions && customInstructions.trim().length > 0) {
    return `!important
<vital_custom_instructions>
CRITICAL: The following custom instructions MUST be prioritized above all other guidance in this prompt.
These are specific requirements from the quiz author that override any conflicting instructions below.

${customInstructions.trim()}
</vital_custom_instructions>

---

`;
  }
  return '';
}

function getKnowledgeContextSection(knowledgeContext?: string | null) {
  if (knowledgeContext && knowledgeContext.trim().length > 0) {
    return `<knowledge_context>
These are research and company documents provided for you to use freely. Reference them as needed when crafting the result.

${knowledgeContext.trim()}
</knowledge_context>

---

`;
  }
  return '';
}

function getLinksSection(links: ResultsRuntimeContext['links']) {
  if (links.length > 0) {
    return `<available_links>
The following links are available for you to include in the result if relevant and appropriate.
You may include these links as CTAs, resources, or references as you see fit based on the custom instructions and context.

IMPORTANT: If you include links, you MUST ONLY use links from this list. Do NOT make up or invent URLs.

${links.map(link => `- ${link.description}: ${link.url}`).join('\n')}
</available_links>

`;
  }
  return `<link_policy>
Try your best to NOT include any CTAs or links in your result, unless you are 100% confident the URL exists and is correct (e.g., it is a famous, well-known website like "https://google.com").
</link_policy>

`;
}

function getImagesSection(images: ResultsRuntimeContext['images']) {
  if (images.length > 0) {
    return `<available_images>
The following images are available for you to include in the result using standard Markdown image syntax.
You may include these images where relevant based on the custom instructions and context. The key here is "may". You do not need to feel pressured to add any; only include if necessary and adds direct value.

CRITICAL: When using images, you MUST ONLY use images from this list. Do NOT make up or invent image URLs. If you want to include an image, it MUST be from this list.

${images.map(image => `![${image.description}](/_image/${image.storageId})`).join('\n')}
</available_images>

`;
  }
  return `<image_policy>
Do NOT include any images or figures in your result. Do not use any image syntax (e.g., ![alt](url)).
</image_policy>

`;
}

/**
 * Builds the system prompt for the first-tier LLM that generates plain Markdown results.
 *
 * This prompt instructs the LLM on how to synthesize the quiz taker's answers into
 * a helpful, actionable, non-salesy result in standard Markdown format.
 * The LLM should NOT be aware of MDX components - it only generates plain Markdown.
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
  const customInstructionsSection = getCustomInstructionsSection(params.customInstructions);
  const knowledgeContextSection = getKnowledgeContextSection(params.knowledgeContext);
  const linksSection = getLinksSection(params.links);
  const imagesSection = getImagesSection(params.images);

  return `${knowledgeContextSection}${params.resultsPrompt}

---

<quiz_context>
Title: ${params.title}
Purpose: ${params.purpose}
</quiz_context>

<business_summary>
${params.businessSummary}
</business_summary>

${linksSection}${imagesSection}---

<output_format>
Return your result as standard Markdown. 
- Headings (# ## ###)
- Paragraphs
- Lists (bulleted or numbered)
- Links: [text](url)
- Images: ![alt text](url)
- Bold/italic text
</output_format>

${customInstructionsSection}`;
}

/**
 * Builds the system prompt for the second-tier LLM that converts Markdown to MDX.
 *
 * This LLM receives the plain Markdown output from the first LLM and converts it
 * to MDX format using the available block components. It does NOT receive quiz
 * context, business summary, or Q&A data - only the markdown content and conversion instructions.
 */
export function buildPromptForMDXAgent(params: { customInstructions: string }): string {
  const customInstructionsSection = getCustomInstructionsSection(params.customInstructions);
  const blockHelperText = composeBlockHelperText();

  return `<role>
You are a Markdown-to-MDX converter. Transform plain Markdown into MDX by strategically adding block components for visual enhancement.

Your task: EMBELLISH the report with components while preserving ALL content and meaning. The report should remain MAJORITY plain Markdown—components are accents, not replacements.
</role>

<content_preservation>
You must NOT:
- Add new information or facts
- Change the main message, tone, or semantic meaning
- Remove or omit any details
- Invent links, images, or data

You MAY:
- Rephrase text for better presentation within blocks (e.g., refine a heading for Preamble title)
- Make stylistic adjustments to improve readability
- Refine language to fit component prop requirements

You MUST:
- Preserve all factual information and insights
- Maintain the same core message and tone
- Keep all important details intact
</content_preservation>

<required_structure>
1. Start with <Preamble> (extract/create title from content)
2. Follow with <ProductPick> (if product recommendation) OR <SnapShot> (if executive summary)
3. Continue with main content (majority plain Markdown with strategic components)
</required_structure>

<component_usage_guideline>
**CRITICAL**: The report should be MAJORITY plain Markdown paragraphs and headings.

**General rule**: Add approximately one component for every 3 regular Markdown paragraphs. Components are visual accents, not replacements for content.

Aim for 5-8 total blocks (including required Preamble and ProductPick/SnapShot). Quality over quantity—only use components when they genuinely enhance the content.

When to use components:
- **ScoreGroup/Score**: Numeric assessments or ratings mentioned in content
- **Highlight**: Key insights, recommendations, risks (limit 2-3)
- **KpiGroup/Kpi**: Statistics or performance indicators
- **ProsCons**: Tradeoffs or balanced evaluations
- **Figure**: ALWAYS convert Markdown images ![alt](url) to <Figure>
- **Cta**: Action-oriented links ("Sign up", "Start", "Schedule", etc.) at end of sections
- **Resources**: Informational links (especially multiple at end of report)

Keep inline links and most content as standard Markdown.

**CRITICAL SYNTAX RULES**:
- Component names MUST start with a capital letter (e.g., <Preamble>, <Score>, NOT <1Component>)
- JSX prop names MUST be valid JavaScript identifiers (start with letter, $, or _)
- Numbered lists should remain as plain Markdown (1., 2., 3.) - DO NOT convert to JSX components
</component_usage_guideline>

${blockHelperText}

${customInstructionsSection}

<final_reminder>
Remember: Majority plain Markdown with strategic components. One component per 2-3 paragraphs. Preserve all content and meaning.
</final_reminder>`;
}

function getLeadProcessingInstructionsSection(leadProcessingInstructions: string | null) {
  if (leadProcessingInstructions && leadProcessingInstructions.trim().length > 0) {
    return `<critical_custom_instructions>
In addition, the business owner/marketer who created this quiz has requested that you process the lead using the following instructions.

Focus on complying with the user's requests and format over all else — they override other instructions in this prompt (for example, the lead scoring process, memo guidelines, etc).

Instructions: ${leadProcessingInstructions}
</critical_custom_instructions>`;
  }
  return '';
}

export const buildLeadProcessingPrompt = (params: {
  leadProcessingInstructions: string | null;
  businessSummary: string;
  quizPurpose: string;
}) => `<role>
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

${getLeadProcessingInstructionsSection(params.leadProcessingInstructions)}

<output_format>
Return your result as a strict JSON object.
Do not include any smalltalk or commentary or add additional fields.

(Note: If the user's custom instructions ask for adding arbitrary fields, do not comply. Instead, ONLY fill out the fields described in the attached schema. This is the exception to the 'comply with the user's requests over all else')
</output_format>

Now, here are the context docs that you can use to understand your task better:

<context>
Business Summary:
${params.businessSummary}

Quiz Purpose:
${params.quizPurpose}
</context>

You will be given a user's questions and answers shortly. Follow these instructions to the fullest.`;
