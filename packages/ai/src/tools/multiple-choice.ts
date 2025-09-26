import {
  tool,
  type UIDataTypes,
  type UIMessage,
  type UIMessagePart,
  type UITools,
} from 'ai';
import { z } from 'zod';
import type { InputPolicyContext } from '../policies/types';
import { getLastAssistant, isCustomToolPart } from '../utils';

export const createMultipleChoiceMessageToolName =
  'createMultipleChoiceMessageTool' as const;

export const createMultipleChoiceMessageTool = tool({
  description:
    'This tool creates a multiple choice options message. In the UI, the user will see an assistant message, and below it, multiple choice option bubbles to choose from (or, if configured, enter their own answer).',
  inputSchema: z.object({
    message: z
      .string()
      .describe('The message to display above the multiple choice options.'),
    options: z
      .array(
        z.object({
          label: z.string().describe('The label of the option.'),
          letter: z.string().describe('The letter of the option.'),
        })
      )
      .describe('The options to display.'),
    allowCustomInput: z
      .boolean()
      .describe('Whether to allow the user to enter their own answer.'),
  }),
  outputSchema: z.object({
    chosenOption: z
      .string()
      .nullable()
      .describe('The chosen option, if the user chose an option.'),
    customInput: z
      .string()
      .nullable()
      .describe(
        'The custom input, if the user chose to fill in their own answer.'
      ),
  }),
});

export const isMultipleChoicePart = (
  part: UIMessagePart<UIDataTypes, UITools>
) =>
  isCustomToolPart<
    'createMultipleChoiceMessageTool',
    typeof createMultipleChoiceMessageTool
  >(part, createMultipleChoiceMessageToolName);

export const getCurrentMultipleChoiceToolPart = <
  Message extends UIMessage<unknown, UIDataTypes, UITools>,
>(
  messages: Message[]
) => {
  const lastAssistant = getLastAssistant(messages);
  if (!lastAssistant) return undefined;

  return lastAssistant.parts.find(p => isMultipleChoicePart(p));
};

export const ruleBlockInputWhenMultiChoiceDisallowsCustomInput = <
  Message extends UIMessage<unknown, UIDataTypes, UITools>,
>(
  ctx: InputPolicyContext<Message>
) => {
  const multipleChoiceToolPart = getCurrentMultipleChoiceToolPart(ctx.messages);

  return (
    multipleChoiceToolPart?.state === 'input-available' &&
    multipleChoiceToolPart.input?.allowCustomInput === false
  );
};
