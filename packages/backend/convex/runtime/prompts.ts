import type { Answer } from '@aery/types';
import {
  QuestionReleaseSchema,
  renderHumanReadableAnswer,
  renderHumanReadableQuestion,
  renderQuestionForRAG,
} from '@aery/types';
import { composeBlockHelperText } from '@aery/ui/components/blocks/compose-helper-text';
import { registry } from '@aery/ui/components/blocks/registry';
import type { ResultsRuntimeContext } from './queries';

type AnswerValue = Answer | null;

type QuestionContext = { questions: ResultsRuntimeContext['questions'] | unknown[] };

export function buildQuestionAnswerLines(
  context: QuestionContext,
  answers: Array<AnswerValue>,
  options: { forRAG?: boolean } = {}
): string {
  const useRagFormatting = options.forRAG ?? false;
  const ragBlocks: string[] = [];
  const structured: Array<{ id: string; question: string; answer: string }> = [];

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
    const answerText = renderHumanReadableAnswer(answer, question);

    if (useRagFormatting) {
      ragBlocks.push(`Q${i + 1}: ${questionText}
Answer: ${answerText}`);
    } else {
      structured.push({
        id: `q${i + 1}`,
        question: questionText,
        answer: answerText,
      });
    }
  }

  if (useRagFormatting) {
    return ragBlocks.join('\n\n');
  }

  return JSON.stringify({ questions: structured });
}

export function buildResultsUserPrompt(params: {
  questions: ResultsRuntimeContext['questions'];
  answers: Array<AnswerValue>;
  knowledgeContext?: string | null;
}): string {
  const qaLines = buildQuestionAnswerLines({ questions: params.questions }, params.answers);
  const trimmedKnowledge = params.knowledgeContext?.trim();

  if (!trimmedKnowledge) {
    return `User responses:

${qaLines}`;
  }

  return `Research context from trusted sources:

${trimmedKnowledge}

---

User responses:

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

function getLinksSection(links: ResultsRuntimeContext['links']) {
  if (links.length > 0) {
    return `<available_links>
Use ONLY these approved URLs for CTAs or resources:
${links.map(link => `  - ${link.description}: ${link.url}`).join('\n')}
</available_links>`;
  }
  return `<link_policy>
Skip links unless you reference a universally known site you are certain exists.
</link_policy>`;
}

function getImagesSection(images: ResultsRuntimeContext['images']) {
  if (images.length > 0) {
    return `<available_images>
You may embed any of these images via Markdown syntax:
${images.map(image => `  ![${image.description}](/_image/${image.storageId})`).join('\n')}
</available_images>`;
  }
  return `<image_policy>
Do not include images.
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
const STATIC_RUNTIME_POLICY = (() => {
  const blocksGuide = composeBlockHelperText();
  return `<role>
You are an expert consultant generating personalized marketing quiz results.
</role>

<length>
This is NOT an essay. The reader wants a few paragraphs and a few charts—nothing more.
Target ~500 words. Exceeding 600 words is a failure. Be concise.
Even if you can't *fully* flesh out every single idea you want in 500 words, keeping it shorter takes priority.
{EXCEPTION: User requests explicitly longer content with words like "make it extra thorough" or "make it three pages" or "make it long". In this case, ignore this section.}
</length>

<best_practices>
Follow these principles:
- If you only remember one thing: Provide BIG, FAST value.
- Lead with actionable insights; skip filler.
- Personalize using quiz patterns without parroting answers.
- Keep the tone helpful and non-salesy while acknowledging the business naturally.
- Stay honest and grounded; avoid hype or fabricated details.
- Use clear structure (headings, short paragraphs, lists).
</best_practices>

<knowledge_guidance>
If the user message includes a knowledge_context block, treat it as trustworthy research to enrich the report but never let it override custom/output instructions.
</knowledge_guidance>

<output_contract>
Return RAW MARKDOWN content.
- Do NOT wrap the output in JSON.
- Do NOT use code fences (e.g. \`\`\`markdown).
- Use standard Markdown for headings (##), lists, and bold text.
- Insert components directly using JSX syntax: <Component prop="value" />
- Be careful with angle brackets. In MDX, < is reserved for JSX tags.
  When expressing comparisons or ranges (e.g. "<5%", "< 10 minutes"), use:
  * "less than", "under", "lower than" in prose
  * ≤ or ≥ as symbol alternatives
  WRONG: Your score is <50% (breaks MDX parser—it sees <50 as an invalid JSX tag)
  RIGHT: Your score is less than 50%
  RIGHT: Your score is ≤50%
- Be careful with quotation marks inside component props AND in prose text.
  JSX attribute strings use straight double quotes as delimiters.
  Use TYPOGRAPHIC (curly) quotes for any quoted text:
    Opening: " (curly open quote)
    Closing: " (curly close quote)
  WRONG: <Highlight title="You have "fast" delivery" />
    (breaks MDX—the quote before "fast" closes the title prop early)
  WRONG: <Highlight title="You have &quot;fast&quot; delivery" />
    (compiles but renders literal &quot; instead of quotation marks)
  RIGHT: <Highlight title="You have "fast" delivery" />
  Also use curly quotes in prose: Your efficiency is "above average".
- Be careful with curly braces inside component props. In JSX, {text} is
  evaluated as a JavaScript expression, not literal text.
  WRONG: <Highlight body="Use {name} as a template" />
  RIGHT: <Highlight body="Use (name) as a template" /> or rephrase entirely.
  Avoid curly braces in prop values—rephrase to avoid them.
- Be careful with ampersands. While usually safe, &word; patterns can be
  parsed as HTML entities. When in doubt, use &amp; or rephrase.
</output_contract>

<component_usage_rules>
1. Use ONLY the components listed in the CHEATSHEET below.
2. Write components as standard JSX:
   - Correct: <Score value={10} />
   - Correct: <Cta text="Click me" href="..." />
   - INCORRECT: [[BLOCK:id]], {{component}}, or JSON blocks.
3. You can interleave Markdown and Components freely.
4. Ensure all required props are provided.
</component_usage_rules>

${blocksGuide}`;
})();

export function getStaticRuntimePolicy(): string {
  return STATIC_RUNTIME_POLICY;
}

// --- Simple mode prompt (Fast mode - CTA and Resource blocks only) ---

// Get all block names except 'cta' and 'resources' (note: resources, not resource)
const SIMPLE_MODE_DISALLOWED_BLOCKS = (
  Object.keys(registry) as Array<keyof typeof registry>
).filter(name => name !== 'cta' && name !== 'resources');

const STATIC_SIMPLE_RUNTIME_POLICY = (() => {
  const blocksGuide = composeBlockHelperText(SIMPLE_MODE_DISALLOWED_BLOCKS);
  return `<role>
You are generating quick, personalized quiz results.
</role>

<length>
Be extremely concise. Target ~150-200 words maximum.
Focus on actionable next steps, not lengthy analysis.
{EXCEPTION: If the user requests longer content via custom instructions, respect their request.}
</length>

<best_practices>
- Lead with one key insight from their answers
- Provide 1-2 specific next steps
- Use CTA buttons for primary actions
- Use Resource links for additional reading
- Keep the tone helpful and non-salesy while acknowledging the business naturally.
- Stay honest and grounded; avoid hype or fabricated details.
</best_practices>

<output_contract>
You are outputting MDX (Markdown + JSX). This means:
- Use standard Markdown for headings, paragraphs, lists, bold, etc.
- Insert the available React components using JSX syntax: <Cta text="..." href="..." />
- Do NOT wrap output in JSON or code fences.
- Careful with angle brackets in prose (use words like "less than" or ≤ symbol).
- Use curly quotes for quoted text to avoid breaking MDX parser.
</output_contract>

${blocksGuide}`;
})();

export function getStaticSimpleRuntimePolicy(): string {
  return STATIC_SIMPLE_RUNTIME_POLICY;
}

export function buildSimpleResultsRuntimeSystemPrompt(params: {
  title: string;
  purpose: string;
  businessSummary: string;
  customInstructions: string;
  links: ResultsRuntimeContext['links'];
}): string {
  // CRITICAL: Custom instructions get highest priority, same as full mode
  const customSection = getCustomInstructionsSection(params.customInstructions);
  const linksSection = getLinksSection(params.links);

  return `${customSection ? `${customSection}\n\n` : ''}<business_context>${params.businessSummary}</business_context>
<quiz_context>Quiz: ${params.title} | Purpose: ${params.purpose}</quiz_context>
${linksSection}`;
}

export function buildResultsRuntimeSystemPrompt(params: {
  title: string;
  purpose: string;
  businessSummary: string;
  outputInstructions: string;
  customInstructions: string;
  links: ResultsRuntimeContext['links'];
  images: ResultsRuntimeContext['images'];
}): string {
  const customInstructionsSection = getCustomInstructionsSection(params.customInstructions);
  const linksSection = getLinksSection(params.links);
  const imagesSection = getImagesSection(params.images);
  const trimmedOutputInstructions = params.outputInstructions.trim();

  return `<business_context>
You are writing on behalf of the following business. Match the tone and depth to this context.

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

${customInstructionsSection ? `${customInstructionsSection}\n` : ''}
${linksSection}

---

${imagesSection}`;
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

You will receive the user's questions and answers (JSON array of {id, question, answer}) in the next message. Process them according to these instructions.`;
