import { aeryPrompt, toolCallGuidance } from '../../utils/aeryprompt';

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
      questionContext?.prompt
        ? `<question_prompt>${questionContext.prompt}</question_prompt>`
        : '',
      listBlock('options', questionContext?.optionLabels),
      questionContext?.hintText
        ? `<hint>${questionContext.hintText}</hint>`
        : '',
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
    questionContext?.prompt
      ? `<question_prompt>${questionContext.prompt}</question_prompt>`
      : '',
    listBlock('sibling_options', questionContext?.optionLabels),
    `<current>${currentValue}</current>`,
    '</target>',
  ]
    .filter(Boolean)
    .join('\n');
}
