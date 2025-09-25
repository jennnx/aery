import {
  tool,
  type UIDataTypes,
  type UITools,
  type UIMessagePart,
  type UIMessage,
} from 'ai';
import z from 'zod';
import type { InputPolicyContext } from '../../policies/types';
import { getLastAssistant, isCustomToolPart } from '../../utils';

export const createQuizFromDetailsToolName =
  'createQuizFromDetailsTool' as const;
export const createQuizFromDetailsTool = tool({
  description:
    'This tool displays your shortMessage, then a confirmation component to the user with your provided summary and full details. The component has two buttons: "Confirm" and "Edit".',
  inputSchema: z.object({
    shortMessage: z
      .string()
      .min(1)
      .describe(
        'Short message to display to the user above the confirmation component.'
      ),
    summary: z
      .string()
      .min(1)
      .describe('Concise summary of the quiz concept, audience, and goals.'),
    fullDetails: z
      .string()
      .min(1)
      .describe(
        'Full details of the quiz provided from the user. Include as much detail as possible.'
      ),
  }),
});

const isCreateQuizFromDetailsToolPart = (
  part: UIMessagePart<UIDataTypes, UITools>
) =>
  isCustomToolPart<
    'createQuizFromDetailsTool',
    typeof createQuizFromDetailsTool
  >(part, createQuizFromDetailsToolName);

export const getCurrentCreateQuizFromDetailsToolPart = <
  Message extends UIMessage<unknown, UIDataTypes, UITools>,
>(
  messages: Message[]
) => {
  const lastAssistant = getLastAssistant(messages);
  if (!lastAssistant) return undefined;
  return lastAssistant.parts.find(p => isCreateQuizFromDetailsToolPart(p));
};

export const ruleBlockInputWhenCreateQuizConfirmVisible = <
  Message extends UIMessage<unknown, UIDataTypes, UITools>,
>(
  ctx: InputPolicyContext<Message>
) => {
  const createQuizFromDetailsToolPart = getCurrentCreateQuizFromDetailsToolPart(
    ctx.messages
  );

  return createQuizFromDetailsToolPart?.state === 'input-available';
};
