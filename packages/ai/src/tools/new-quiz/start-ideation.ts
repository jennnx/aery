import {
  tool,
  type UIDataTypes,
  type UIMessage,
  type UIMessagePart,
  type UITools,
} from 'ai';
import * as z3 from 'zod/v3';
import z from 'zod/v4';
import { getLastAssistant, isCustomToolPart } from '../../utils';

export const confirmIdeateQuizFlowName = 'confirmIdeateQuizFlow' as const;

export const ideationOutputSchema = z.object({
  ideaName: z.string(),
  ideaOneLiner: z.string(),
  ideaFullDescription: z.string(),
  ideaSupportingStat: z.object({
    text: z.string(),
    source: z.string(),
  }),
  ideaSlot: z.enum(['best', 'runner_up', 'creative']),
});

// V3 needed to satisfy convex
export const ideationOutputSchemaV3 = z3.object({
  ideaName: z3.string(),
  ideaOneLiner: z3.string(),
  ideaFullDescription: z3.string(),
  ideaSupportingStat: z3.object({
    text: z3.string(),
    source: z3.string(),
  }),
  ideaSlot: z3.enum(['best', 'runner_up', 'creative']),
});

export const confirmIdeateQuizTool = tool({
  description:
    'Calling this tool will display a confirmation button to the user with the text `Start Brainstorming`. Provide a short message that will be rendered above the CTA, as well as details learned from your current conversation. Once the button is clicked, our AI will generate three concrete quiz ideas and return them as quiz outputs. It will take about one minute, and the user should stay on this page while it finishes loading.',
  inputSchema: z.object({
    shortMessage: z
      .string()
      .describe(
        'A short message to be rendered above the CTA, explaining what the user can expect from the brainstorming process.'
      ),
    details: z
      .string()
      .describe(
        "Details learned from your conversation with the user. Provide as much relevant information as possible — this will ensure the quiz ideas are as accurate and relevant as possible. You do NOT need to include any information that wasn't explicitly provided by the user (e.g. pre-existing business summary)."
      ),
  }),
  outputSchema: z.array(z.string()),
});

export const isConfirmIdeateQuizFlowPart = (
  part: UIMessagePart<UIDataTypes, UITools>
) =>
  isCustomToolPart<'confirmIdeateQuizFlow', typeof confirmIdeateQuizTool>(
    part,
    confirmIdeateQuizFlowName
  );

export const getCurrentConfirmIdeateQuizFlowPart = <
  Message extends UIMessage<unknown, UIDataTypes, UITools>,
>(
  messages: Message[]
) => {
  const lastAssistant = getLastAssistant(messages);
  if (!lastAssistant) return undefined;
  return lastAssistant.parts.find(p => isConfirmIdeateQuizFlowPart(p));
};
