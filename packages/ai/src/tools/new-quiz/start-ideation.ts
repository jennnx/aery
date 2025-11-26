import { tool, type UIDataTypes, type UIMessage, type UIMessagePart, type UITools } from 'ai';
import z from 'zod';
import { getLastAssistant, isCustomToolPart } from '../../utils';

export const confirmIdeateQuizFlowName = 'confirmIdeateQuizFlow' as const;

export const ideationOutputSchema = z.object({
  ideaName: z.string(),
  ideaOneLiner: z.string(),
  ideaFullDescription: z.string(),
  ideaSupportingStat: z.string(),
  ideaSlot: z.enum(['best', 'runner_up', 'creative']),
});

export const confirmIdeateQuizTool = tool({
  description:
    'Displays a "Start Brainstorming" button. Call this after sending a text message summarizing what you learned. When clicked, AI generates three quiz ideas (~1 minute).',
  inputSchema: z.object({
    details: z
      .string()
      .describe(
        'Details learned from the conversation. Include relevant information the user provided to ensure accurate quiz ideas.'
      ),
  }),
  outputSchema: z.array(z.string()),
});

export const isConfirmIdeateQuizFlowPart = (part: UIMessagePart<UIDataTypes, UITools>) =>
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
  if (!lastAssistant) return;
  return lastAssistant.parts.find(p => isConfirmIdeateQuizFlowPart(p));
};
