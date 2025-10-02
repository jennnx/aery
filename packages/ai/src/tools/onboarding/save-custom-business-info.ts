import {
  tool,
  type UIDataTypes,
  type UIMessage,
  type UIMessagePart,
  type UITools,
} from 'ai';
import { z } from 'zod';
import { getLastAssistant, isCustomToolPart } from '../../utils';

export const saveCustomBusinessInformationToolName =
  'saveCustomBusinessInformation' as const;

export const saveCustomBusinessInformationTool = tool({
  description:
    'Persist user-provided business details when no website is available. Call this only after gathering the name, what they offer, who it is for, and any additional notes.',
  inputSchema: z.object({
    messageToUser: z
      .string()
      .describe(
        'Short message confirming to the user that their business details are saved.'
      ),
    businessName: z
      .string()
      .min(1)
      .describe('The business name inferred from the conversation.'),
    offering: z
      .string()
      .min(1)
      .describe('What the business sells or provides.'),
    idealCustomer: z
      .string()
      .min(1)
      .describe('The ideal customer profile based on the conversation.'),
    rawNotes: z
      .string()
      .describe('Verbatim notes or transcript snippets supplied by the user.'),
  }),
  outputSchema: z.object({
    success: z.boolean(),
    summary: z.string().nullable(),
    error: z.string().nullable(),
  }),
});

export const isSaveCustomBusinessInformationPart = (
  part: UIMessagePart<UIDataTypes, UITools>
) =>
  isCustomToolPart<
    typeof saveCustomBusinessInformationToolName,
    typeof saveCustomBusinessInformationTool
  >(part, saveCustomBusinessInformationToolName);

export const getCurrentSaveCustomBusinessInformationPart = <
  Message extends UIMessage<unknown, UIDataTypes, UITools>,
>(
  messages: Message[]
) => {
  const lastAssistant = getLastAssistant(messages);
  if (!lastAssistant) return undefined;
  return lastAssistant.parts.find(p => isSaveCustomBusinessInformationPart(p));
};
