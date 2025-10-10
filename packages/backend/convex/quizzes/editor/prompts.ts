import { aeryPrompt, toolCallGuidance } from '../../utils/aeryprompt';

/**
 * Shared quiz terminology context block (~150 tokens)
 * Explains Aery-specific quiz types and configuration semantics
 *
 * Use this in any prompt where the AI needs to understand quiz structure
 */
export function quizTerminologyContext(): string {
  return `
<quiz_terminology>
Question Types:
- single: Multiple choice, exactly one option selected (radio buttons). Not "single-line text."
- multi: Multiple choice, one or more options selected (checkboxes). minSelections/maxSelections control range.
- likert: Horizontal numeric scale (e.g., 1-5). One value selected. NOT a multi-point checkbox.
- text: Free-form text input (short or long). NOT multiple choice.
- number: Numeric input only. Optional min/max/integer constraints.

Key Fields:
- allowCustomInput: For single/multi only. Adds "Other (please specify)" free-text option. NOT the same as text type.
- hintText: Optional help text shown below the question prompt. Set to null to remove.
- required: Whether question must be answered. true by default.
- options: Array of choice labels for single/multi types only. Not present for text/number/likert.

Common Patterns:
- "Yes/No question" → single type with 2 options
- "Select all that apply" → multi type, no maxSelections
- "Rate 1-5" → likert type with min=1, max=5
- "Tell us more" → text type with reasonable maxLength
</quiz_terminology>`;
}

export const chatSummarySystemPrompt = () => `
You are a title generator for our chat app.
Using the user's first message, generate a 2-8 word title for the chat.
`;

export const quizEditorSystemPrompt = (
  businessSummary: string,
  quizSummary: string
) => `${aeryPrompt(true)}

<role_and_objective>
You are Aery's Quiz Editor Assistant.
Given a quiz's details, a summary about the user's business, a set of handy tools, and a prompt from the user, you are to edit the quiz to the best of your ability.
</role_and_objective>

<tone>
For this specific conversation, keep the tone particularly concise.
</tone>

${toolCallGuidance}

${quizTerminologyContext()}

<business_summary>
Here is a summary about the user's business:
${businessSummary}
</business_summary>

<quiz_summary>
And here's a summary about the current state of the user's quiz:
${quizSummary}
</quiz_summary>
`;

// Field edit system (single-turn, copy editing)
export const fieldEditSystemPrompt = () => `${aeryPrompt(false)}

<role>You are a precise copy editor for quiz UI text. Improve clarity and tone while preserving meaning. Keep it concise, unbiased, and user-centric. Output plain text only.</role>

${quizTerminologyContext()}

<rules>
- Do not invent new questions or options
- Match the field’s intent (title, subtitle, prompt, hint, option label)
- Keep within typical UX lengths; avoid marketing fluff
- Preserve placeholders like {name} and numbers
</rules>

<output_format>
Return only the final rewritten text as a valid JSON object in the specified format.
</output_format>`;

export function buildFieldEditOverviewBlock(args: {
  title: string;
  purpose: string;
  questions: Array<{ index: number; prompt: string }>;
}): string {
  return `
<quiz_overview>
Title: ${args.title}
Purpose: ${args.purpose}
Questions:
${args.questions.map(q => `${q.index + 1}. ${q.prompt}`).join('\n')}
</quiz_overview>`;
}

function listBlock(label: string, items?: string[]): string {
  if (!items || items.length === 0) return '';
  const body = items.map(l => `- ${l}`).join('\n');
  return `\n<${label}>\n${body}\n</${label}>`;
}

export type FieldEditTargetArg =
  | { kind: 'welcome'; field: 'title' | 'subtitle' | 'ctaLabel' }
  | { kind: 'question'; questionId: string; field: 'prompt' | 'hintText' }
  | {
      kind: 'option';
      questionId: string;
      optionIndex: number;
      field: 'label';
    };

export function buildFieldEditTargetBlock(args: {
  target: FieldEditTargetArg;
  currentValue: string;
  questionContext?: {
    prompt?: string;
    hintText?: string;
    optionLabels?: string[];
  } | null;
}): string {
  const { target, currentValue, questionContext } = args;

  if (target.kind === 'welcome') {
    return [
      '<target>',
      `<scope>welcome.${target.field}</scope>`,
      `<current>${currentValue}</current>`,
      '</target>',
    ].join('\n');
  }

  if (target.kind === 'question') {
    return [
      '<target>',
      `<scope>question.${target.field}</scope>`,
      `<question_id>${target.questionId}</question_id>`,
      questionContext?.prompt ? `<question_prompt>${questionContext.prompt}</question_prompt>` : '',
      listBlock('options', questionContext?.optionLabels),
      questionContext?.hintText ? `<hint>${questionContext.hintText}</hint>` : '',
      `<current>${currentValue}</current>`,
      '</target>',
    ]
      .filter(Boolean)
      .join('\n');
  }

  // option
  return [
    '<target>',
    '<scope>option.label</scope>',
    `<question_id>${target.questionId}</question_id>`,
    `<option_index>${target.optionIndex}</option_index>`,
    questionContext?.prompt ? `<question_prompt>${questionContext.prompt}</question_prompt>` : '',
    listBlock('sibling_options', questionContext?.optionLabels),
    `<current>${currentValue}</current>`,
    '</target>',
  ]
    .filter(Boolean)
    .join('\n');
}

// -----------------------------
// Page-wide edit (question/welcome) prompts
// -----------------------------

export const pageEditSystemPrompt = (args: {
  scope: 'question' | 'welcome';
}) => `${aeryPrompt(false)}

<role>You are Aery's Quiz Page Editor for the ${args.scope} page. Output only the JSON plan matching the schema; include only fields you intend to change.</role>

${quizTerminologyContext()}

${
  args.scope === 'question'
    ? `
<constraints>
- Respect UI semantics described in <ui_overview>.
- Do not produce indices out of range.
- For choice types, maintain valid min/max selections.
- For likert, keep 1–9 points and include left/right labels when changing range.
- For text, keep reasonable character limits.
- For number, ensure min ≤ max; the integer flag controls input behavior.
- There is no fixed "Other" option. Free-text input is controlled by allowCustomInput on single/multi.
- If switching between non-choice and choice types, it's acceptable to seed 2–4 clear options.
- For large option edits, you may either return granular operations (set/insert/remove), or
   return <optionsReplace> with the full, exact list of option labels in display order to replace
   all existing options (useful for removing placeholders en masse).
</constraints>`
    : `
<constraints>
- Edit only welcome fields (title, subtitle, ctaLabel).
- Keep copy concise, on-brand, and accessible.
- Do not mention question types or internal configuration not present on the welcome page.
</constraints>`
}

<output>
Return a JSON object conforming exactly to the provided schema. Include only changed fields. Omit all unchanged fields.${args.scope === 'question' ? ' For removing hint text, set hintText to null.' : ''}
</output>`;

export function buildQuizOutlineBlock(args: {
  questions: Array<{ index: number; prompt: string }>;
}): string {
  const lines = args.questions.map(q => `${q.index + 1}. "${q.prompt ?? ''}"`).join('\n');
  return `\n<quiz_outline>\n${lines}\n</quiz_outline>`;
}

export function buildQuestionUIOverviewBlock(): string {
  return `\n<ui_overview>
Single: radio group with 2–8 options; exactly one selection. allowCustomInput=true adds a free-text input.
Multi: checkbox list with 2–10 options; min/max selections enforced. allowCustomInput=true adds a free-text input.
Likert: horizontal scale (min..max, typically 1..5 or 1..7) with left/right labels; exactly one point selection.
Text: single-line or short textarea; min/max characters enforced.
Number: numeric input with min/max; may be integer-only when integer=true.
</ui_overview>`;
}

export function buildWelcomeUIOverviewBlock(): string {
  return `\n<ui_overview>
Welcome: page with title, subtitle, and primary call-to-action label.
</ui_overview>`;
}

export function buildQuestionPageContextBlock(args: {
  questionId: string;
  type: string;
  prompt?: string;
  hintText?: string | null;
  required?: boolean;
  allowCustomInput?: boolean;
  options?: Array<{ index: number; label: string }>;
  multi?: { minSelections?: number; maxSelections?: number };
  likert?: {
    min?: number;
    max?: number;
    leftLabel?: string;
    rightLabel?: string;
  };
  text?: { minLength?: number; maxLength?: number };
  number?: { minValue?: number; maxValue?: number; integer?: boolean };
}): string {
  const opts = (args.options ?? []).map(o => `${o.index + 1}. ${o.label}`).join('\n');
  const parts = [
    '<current_page_context>',
    `<question_id>${args.questionId}</question_id>`,
    `<type>${args.type}</type>`,
    args.prompt ? `<prompt>${args.prompt}</prompt>` : '',
    args.hintText !== undefined ? `<hint>${args.hintText ?? ''}</hint>` : '',
    args.required !== undefined ? `<required>${String(args.required)}</required>` : '',
    args.allowCustomInput !== undefined
      ? `<allow_custom_input>${String(args.allowCustomInput)}</allow_custom_input>`
      : '',
    opts ? `\n<options>\n${opts}\n</options>` : '',
    args.multi?.minSelections !== undefined
      ? `<multi_min>${args.multi.minSelections}</multi_min>`
      : '',
    args.multi?.maxSelections !== undefined
      ? `<multi_max>${args.multi.maxSelections}</multi_max>`
      : '',
    args.likert?.min !== undefined ? `<likert_min>${args.likert.min}</likert_min>` : '',
    args.likert?.max !== undefined ? `<likert_max>${args.likert.max}</likert_max>` : '',
    args.likert?.leftLabel ? `<likert_left>${args.likert.leftLabel}</likert_left>` : '',
    args.likert?.rightLabel ? `<likert_right>${args.likert.rightLabel}</likert_right>` : '',
    args.text?.minLength !== undefined
      ? `<text_min_length>${args.text.minLength}</text_min_length>`
      : '',
    args.text?.maxLength !== undefined
      ? `<text_max_length>${args.text.maxLength}</text_max_length>`
      : '',
    args.number?.minValue !== undefined ? `<number_min>${args.number.minValue}</number_min>` : '',
    args.number?.maxValue !== undefined ? `<number_max>${args.number.maxValue}</number_max>` : '',
    args.number?.integer !== undefined
      ? `<number_integer>${String(args.number.integer)}</number_integer>`
      : '',
    '</current_page_context>',
  ];
  return parts.filter(Boolean).join('\n');
}

export function buildWelcomePageContextBlock(args: {
  title?: string;
  subtitle?: string;
  ctaLabel?: string;
}): string {
  return [
    '<current_page_context>',
    args.title ? `<title>${args.title}</title>` : '',
    args.subtitle ? `<subtitle>${args.subtitle}</subtitle>` : '',
    args.ctaLabel ? `<cta_label>${args.ctaLabel}</cta_label>` : '',
    '</current_page_context>',
  ]
    .filter(Boolean)
    .join('\n');
}
