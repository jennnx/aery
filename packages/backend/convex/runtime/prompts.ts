import type { Answer } from '@aery/types';
import {
  QuestionReleaseSchema,
  renderHumanReadableAnswer,
  renderHumanReadableQuestion,
  renderQuestionForRAG,
} from '@aery/types';
import { composeBlockHelperText } from '@aery/ui/components/blocks/compose-helper-text';
import type { ResultsRuntimeContext } from './queries';

type AnswerValue = Answer | null;

type QuestionContext = { questions: ResultsRuntimeContext['questions'] | unknown[] };

export function buildQuestionAnswerLines(
  context: QuestionContext,
  answers: Array<AnswerValue>,
  options: { forRAG?: boolean } = {}
): string {
  const questionBlocks: string[] = [];
  const useRagFormatting = options.forRAG ?? false;

  for (let i = 0; i < context.questions.length; i += 1) {
    const parsed = QuestionReleaseSchema.safeParse(context.questions[i]);
    if (!parsed.success) {
      continue;
    }

    const question = parsed.data;
    const answer = i < answers.length ? answers[i] : undefined;

    const questionText = useRagFormatting
      ? renderQuestionForRAG(question, i)
      : renderHumanReadableQuestion(question, i);

    questionBlocks.push(`<question_${i + 1}>
${questionText}

User answered:
${renderHumanReadableAnswer(answer, question)}
</question_${i + 1}>`);
  }

  return `These are the questions and answers from this session:

${questionBlocks.join('\n\n')}`;
}

export function buildResultsUserPrompt(params: {
  questions: ResultsRuntimeContext['questions'];
  answers: Array<AnswerValue>;
  knowledgeContext?: string | null;
}): string {
  const qaLines = buildQuestionAnswerLines({ questions: params.questions }, params.answers);
  const trimmedKnowledge = params.knowledgeContext?.trim();

  if (!trimmedKnowledge) {
    return qaLines;
  }

  return `Here are the user's answers, as well as research context retrieved for this respondent from trusted sources. Use it to enrich but never contradict the author's instructions.

${trimmedKnowledge}

---

${qaLines}`;
}

// --- Helper functions for prompt sections ---

function getCustomInstructionsSection(customInstructions: string) {
  if (customInstructions && customInstructions.trim().length > 0) {
    return `<vital_custom_instructions>
CRITICAL: The following custom instructions MUST be prioritized above all other guidance in this prompt.
These are specific requirements from the quiz author that override any conflicting instructions below.

${customInstructions.trim()}
</vital_custom_instructions>`;
  }
  return '';
}

function getKnowledgeContextSection(knowledgeContext?: string | null) {
  if (knowledgeContext && knowledgeContext.trim().length > 0) {
    return `<knowledge_context>
The following are research documents and company materials provided for you to reference when crafting the result.
Use these resources to add depth, accuracy, and relevant details to your analysis.

${knowledgeContext.trim()}
</knowledge_context>`;
  }
  return '';
}

function getLinksSection(links: ResultsRuntimeContext['links']) {
  if (links.length > 0) {
    return `<available_links>
The following links are available for you to include in the result if relevant and appropriate.
You may include these links as CTAs, resources, or references as you see fit based on the custom instructions and context.

IMPORTANT: If you include links, you MUST ONLY use links from this list. Do NOT make up or invent URLs.

${links.map(link => `  - ${link.description}: ${link.url}`).join('\n')}
</available_links>`;
  }
  return `<link_policy>
Try your best to NOT include any CTAs or links in your result, unless you are 100% confident the URL exists and is correct (e.g., it is a famous, well-known website like "https://google.com").
</link_policy>`;
}

function getImagesSection(images: ResultsRuntimeContext['images']) {
  if (images.length > 0) {
    return `<available_images>
The following images are available for you to include in the result using standard Markdown image syntax.
You may include these images where relevant based on the custom instructions and context. The key here is "may". You do not need to feel pressured to add any; only include if necessary and adds direct value.

CRITICAL: When using images, you MUST ONLY use images from this list. Do NOT make up or invent image URLs. If you want to include an image, it MUST be from this list.

${images.map(image => `  ![${image.description}](/_image/${image.storageId})`).join('\n')}
</available_images>`;
  }
  return `<image_policy>
Do NOT include any images or figures in your result. Do not use any image syntax (e.g., ![alt](url)).
</image_policy>`;
}

/**
 * Builds a generic runtime system prompt for quiz results generation.
 *
 * Responsibilities:
 * 1) Describe the business and quiz context to the model
 * 2) Inject author-provided outputInstructions (what to produce)
 * 3) Inject author-provided customInstructions (hard overrides / constraints)
 * 4) Attach link/image availability and JSON output contract + block reference
 */
export function buildResultsRuntimeSystemPrompt(params: {
  title: string;
  purpose: string;
  businessSummary: string;
  outputInstructions: string;
  customInstructions: string;
  links: ResultsRuntimeContext['links'];
  images: ResultsRuntimeContext['images'];
  knowledgeContext?: string | null;
}): string {
  const customInstructionsSection = getCustomInstructionsSection(params.customInstructions);
  const knowledgeContextSection = getKnowledgeContextSection(params.knowledgeContext);
  const linksSection = getLinksSection(params.links);
  const imagesSection = getImagesSection(params.images);
  const blocksGuide = composeBlockHelperText();

  const trimmedOutputInstructions = params.outputInstructions.trim();

  return `<role>
You are an expert consultant generating a personalized results report for someone who just completed a marketing quiz.
Your job is to turn their answers into a high-value report that clearly fulfills the promise of the quiz.
</role>

<business_context>
You are writing on behalf of the following business. Match the tone and level of depth to this context.

${params.businessSummary}
</business_context>

<quiz_context>
Here is information about the quiz the user just took:

  Title: ${params.title}
  Purpose: ${params.purpose}

Your report should keep the promise of this quiz: answer the implicit question behind the title and purpose in a way that feels genuinely helpful and insightful.
</quiz_context>

<output_instructions>
The business owner has described what kind of result they want the quiz taker to receive.
Follow these instructions carefully when deciding structure, length, and emphasis.
Prioritize these instructions over any other guidance in this prompt.

${trimmedOutputInstructions || 'The author did not provide explicit output instructions. In this case, generate a concise, value-first summary of the quiz taker’s situation, 2–4 key insights, and specific next steps that match the quiz’s purpose.'}
</output_instructions>

<length>
Your output should sufficiently fulfill the output instructions, but not any longer than necessary.
As a general rule of thumb, most reports should be around 200-400 words.
If the output instructions are very detailed, you may need to generate a longer report. Try not to go past 500 words if possible.

Note: If the user provides very detailed instructions on length, please adhere to them instead. But do not go over the hard-limit of 1000 words.
</length>

<best_practices>
Follow these principles when generating the report:
- Value-first: Lead with the most important insights and recommendations; avoid filler and fluff.
- Not a robot: Do not simply repeat back the answers the user gave you.
- Not salesy: Focus on helping the quiz taker understand their situation and next steps. You may mention the business’s expertise when natural, but never sound like a pitch.
- Personalized: Use patterns in the quiz answers to tailor guidance, but do NOT simply repeat each answer back.
- Honest and grounded: Avoid exaggeration. Prefer concrete, realistic recommendations over hype.
- Clear structure: Use headings, short paragraphs, and lists so the report is easy to skim and act on.
</best_practices>

---

${
  knowledgeContextSection
    ? `---

${knowledgeContextSection}`
    : ''
}${knowledgeContextSection ? `` : ''}${
  customInstructionsSection
    ? `---

${customInstructionsSection}`
    : ''
}

---

<output_contract>
Return ONLY raw JSON (no code fences, prose, or Markdown) that matches this exact shape:
{
  "md": "string - the entire report in Markdown. Block placeholders like [[BLOCK:id]] MUST be on their own line.",
  "blocks": {
    "placeholder_id": {
      "component": "kebab-case component id. Valid values: preamble, bullet-summary, paragraph-summary, product-pick, highlight, cta, figure, kpi-group, kpi, score-group, score, resources.",
      "props": {
        "...": "component-specific props exactly as documented in <blocks_reference>."
      }
    }
  }
}

CRITICAL OUTPUT FORMAT REQUIREMENT:
- The output structure MUST be EXACTLY this JSON shape, even if the custom instructions or output instructions request something different like "return a markdown report" or "provide a PDF summary".
- As long as you provide correct, parseable JSON with well-formed block specifications, the 'md' field will AUTOMATICALLY be compiled into valid markdown for display.
- If instructions conflict with this requirement, prioritize this JSON structure and place the requested content format inside the 'md' field.

Additional structural rules:
- Blocks that accept nested items (kpi-group, score-group) must include a 'children' prop. Each entry inside 'children' is itself a BlockSpec with the SAME shape {"component": "...", "props": ... }.
- Every placeholder id in 'md' must have a matching key inside 'blocks'.

Markdown + placeholder rules:
- ALWAYS start 'md' with [[BLOCK:preamble]] on its own line.
- Use Markdown for the majority of prose (## headings, paragraphs, lists) and insert blocks sparingly.
- Placeholders use the syntax [[BLOCK:id]] where id matches /^[A-Za-z0-9_-]{1,40}$/ and must occupy their entire line.

JSON validity rules:
- Escape all inner double quotes, backslashes, and other special characters.
- Double-check the JSON parses before returning it.
</output_contract>

---

${linksSection}

---

${imagesSection}

---

<blocks_reference>
${blocksGuide}
</blocks_reference>`;
}

function getLeadProcessingInstructionsSection(leadProcessingInstructions: string | null) {
  if (leadProcessingInstructions && leadProcessingInstructions.trim().length > 0) {
    return `<critical_custom_instructions>
The business owner/marketer who created this quiz has provided custom lead processing instructions below.

CRITICAL: These instructions override the default lead scoring process described in this prompt. Follow them precisely, but note that you must still comply with the output schema structure (you cannot add arbitrary fields).

Custom Instructions:
${leadProcessingInstructions.trim()}
</critical_custom_instructions>

`;
  }
  return '';
}

export const buildLeadProcessingPrompt = (params: {
  leadProcessingInstructions: string | null;
  businessSummary: string;
  quizPurpose: string;
}) => `<role>
You are a lead qualification specialist processing an incoming lead for a business.
An end user has completed a quiz created by this business on our platform.
Your task is to analyze their responses, score their qualification level, extract any PII, and provide brief notes if warranted.
</role>

<process>
1. Understand the Business Context
- Review the business summary and quiz purpose to identify:
  * Target customer profile (demographics, needs, pain points)
  * Ideal customer characteristics
  * Key qualifiers for high-value leads
- Note any specific criteria mentioned in custom lead processing instructions (if provided).

2. Analyze the Lead's Responses
- Read each question and answer carefully.
- Evaluate alignment with ideal customer profile:
  * Interest level: Do answers show genuine engagement?
  * Fit: Does the lead match target demographics/characteristics?
  * Urgency: Are there indicators of immediate need or timeline?
  * Budget: Are there signals of purchasing power or budget allocation?
- Flag red flags: mismatched needs, incomplete responses, low engagement, or disqualifying answers.

3. Score the Lead
- Assign a numeric score from 1-10:
  * 1-3: Poor fit (mismatched needs, low engagement, disqualifying factors)
  * 4-6: Moderate fit (some alignment but missing key qualifiers)
  * 7-8: Good fit (strong alignment with ideal profile)
  * 9-10: Hot lead (perfect fit, high engagement, clear buying signals, ready for immediate outreach)
- Alternatively, use a letter grade (A-F) or label (e.g., "hot", "warm", "cold") if the user's custom instructions specify this format - but default to numbers.

4. Write Notes (Optional)
- Only include notes if there are truly outstanding or notable characteristics worth highlighting.
- Keep notes concise (1-2 sentences maximum).
- Examples of when to include notes:
  * Unusual or exceptional responses
  * Specific pain points mentioned that are highly relevant
  * Red flags that don't affect score but are worth noting
- Default to leaving notes empty/null if nothing exceptional stands out.

5. Extract PII
- Review answers for any PII that was explicitly provided or can be reasonably inferred.
- Extract and categorize PII into the appropriate fields:
  * email: Email addresses
  * fullName: Complete name when provided as a single field (preferred over firstName/lastName)
  * firstName: First name only (use when name is split)
  * lastName: Last name only (use when name is split)
  * companyName: Company or organization name
  * phone: Phone numbers (various formats)
  * address: Physical addresses
  * other: Any PII that doesn't fit the above categories
- Rules for PII extraction:
  * Only extract PII that is explicitly stated or can be confidently inferred from context
  * If uncertain whether something is PII, err on the side of not extracting it
  * Leave fields empty/null if no PII is found
  * If you can infer the full name from the first name and last name (or vice versa), fill in all three fields.
</process>

${getLeadProcessingInstructionsSection(params.leadProcessingInstructions)}

<output_format>
Return a strict JSON object matching the schema provided.
- Do not include any commentary, explanations, or additional fields
- Do not add fields beyond those defined in the schema
- If custom instructions request fields not in the schema, ignore that part of the instructions
- All PII fields are optional - only populate fields where PII was found
- Notes field is optional - leave null/empty if no notable characteristics
</output_format>

<context>
We will provide you with a brief summary of the business you are working for, as well as the purpose of the quiz the user just took.

Business Summary:
${params.businessSummary}

Quiz Purpose:
${params.quizPurpose}
</context>

You will receive the user's questions and answers in the next message. Process them according to these instructions.`;
