import {
  type InferUITool,
  tool,
  type UIDataTypes,
  type UIMessage,
  type UIMessagePart,
  type UITools,
} from 'ai';
import z from 'zod';
import { getLastAssistant, isCustomToolPart } from '../../utils';
import { ideationOutputSchema } from './start-ideation';

export const chooseIdeaToolName = 'chooseIdea';
export const chooseIdeaTool = tool({
  description:
    'Displays quiz idea cards in the UI. You MUST call this tool to show the ideas - they will NOT appear otherwise. After a brief intro message, immediately call this tool with the ideas array.',
  inputSchema: z.object({
    ideas: z.array(ideationOutputSchema),
  }),
});

/**
 * Type representing a single quiz idea from the chooseIdea tool.
 * Derived directly from the AI SDK tool definition to ensure type safety.
 */
export type ChooseIdeaItem = InferUITool<typeof chooseIdeaTool>['input']['ideas'][number];

export const isChooseIdeaToolPart = (part: UIMessagePart<UIDataTypes, UITools>) =>
  isCustomToolPart<'chooseIdea', typeof chooseIdeaTool>(part, chooseIdeaToolName);

export const getCurrentChooseIdeaToolPart = <
  Message extends UIMessage<unknown, UIDataTypes, UITools>,
>(
  messages: Message[]
) => {
  const lastAssistant = getLastAssistant(messages);
  if (!lastAssistant) return;
  return lastAssistant.parts.find(p => isChooseIdeaToolPart(p));
};
