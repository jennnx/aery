import { tool, type UIDataTypes, type UIMessage, type UIMessagePart, type UITools } from 'ai';
import z from 'zod';
import type { InputPolicyContext } from '../../policies/types';
import { getLastAssistant, isCustomToolPart } from '../../utils';

export const confirmCreateQuizToolName = 'confirmCreateQuiz' as const;
export const confirmCreateQuizTool = tool({
  description:
    'Only call this tool when the user explicitly stated that they have a specific quiz idea in mind. This tool displays your shortMessage, then a confirmation component to the user with your provided summary and full details. The component has a single Confirm action. Let the user know they can type in the chat if they want any adjustments before confirming. The summary should be 2–3 sentences describing what the quiz is about, any specific goals the user mentioned (if any), and what the outcome is for the end user.',
  inputSchema: z.object({
    title: z.string().min(1).describe('The proposed title for the new quiz.'),
    shortMessage: z
      .string()
      .min(1)
      .describe('Short message to display to the user above the confirmation component.'),
    summary: z
      .string()
      .min(1)
      .describe(
        '2–3 sentence summary describing what the quiz is about, any specific goals the user mentioned (if any), and what the outcome is for the end user.'
      ),
    fullDetails: z
      .string()
      .min(1)
      .describe(
        'Full details of the quiz provided from the user. Include as much detail as possible.'
      ),
  }),
});

const isConfirmCreateQuizToolPart = (part: UIMessagePart<UIDataTypes, UITools>) =>
  isCustomToolPart<'confirmCreateQuiz', typeof confirmCreateQuizTool>(
    part,
    confirmCreateQuizToolName
  );

export const getCurrentConfirmCreateQuizToolPart = <
  Message extends UIMessage<unknown, UIDataTypes, UITools>,
>(
  messages: Message[]
) => {
  const lastAssistant = getLastAssistant(messages);
  if (!lastAssistant) return;
  return lastAssistant.parts.find(p => isConfirmCreateQuizToolPart(p));
};

export const ruleBlockInputWhenConfirmCreateVisible = <
  Message extends UIMessage<unknown, UIDataTypes, UITools>,
>(
  ctx: InputPolicyContext<Message>
) => {
  const confirmCreateQuizToolPart = getCurrentConfirmCreateQuizToolPart(ctx.messages);

  return confirmCreateQuizToolPart?.state === 'input-available';
};
