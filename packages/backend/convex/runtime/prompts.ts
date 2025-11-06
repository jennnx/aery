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
 * Builds a single-agent system prompt that instructs the LLM to:
 * 1) Generate the full report as Markdown in "md"
 * 2) Insert block placeholders as [[BLOCK:id]] on their own lines
 * 3) Provide a "blocks" object mapping ids → { component, props, richText?, children? }
 * 4) Follow link/image constraints and custom instructions
 */
export function buildResultsSingleAgentSystem(params: {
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
  const blocksGuide = composeBlockHelperText(); // We keep detailed block docs for reference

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

<output_contract>
Return ONLY a strict JSON object with the following shape:
{
  "md": "string - the main report in Markdown. If you want to use a block, put a placeholder on its OWN LINE like [[BLOCK:some_id]]",
  "blocks": {
    "some_id": {
      "component": "Component identifier in kebab-case only: snapshot, preamble, product-pick, highlight, cta, figure, kpi-group, kpi, score-group, score, resources.",
      "props": {
        "...": "props required by that component",
        "richText": "optional Markdown body when the component expects children (e.g., SnapShot). Do NOT include placeholders inside richText.",
        "children": [ /* optional nested blocks for container components such as kpi-group or score-group */ ]
      }
    },
    "...": { /* more blocks */ }
  }
}

CRITICAL RULES:
- Placeholders must be exactly on their own line: [[BLOCK:id]] with id matching /^[A-Za-z0-9_-]{1,40}$/.
- Do NOT return MDX. Do NOT include code fences. Return JSON only.
- Use Markdown for the majority of content (headings, paragraphs, lists).
- Do NOT place placeholders inside code fences or inside component richText.
- For SnapShot: If you include it, supply body via props.richText (Markdown only — no HTML/JSX, no placeholders).

Link/Image policy above is strict. Do not invent URLs or images.
</output_contract>

${customInstructionsSection}

<blocks_reference>
${blocksGuide}
</blocks_reference>`;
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
