import {
  type InferUITool,
  tool,
  type UIDataTypes,
  type UIMessage,
  type UIMessagePart,
  type UITools,
} from 'ai';
import z from 'zod/v4';
import { getLastAssistant, isCustomToolPart } from '../../utils';
import { ideationOutputSchema } from './start-ideation';

export const chooseIdeaToolName = 'chooseIdea';
export const chooseIdeaTool = tool({
  description: `Display three quiz ideas to the user in a rich, interactive UI.
    Each idea is represented by a card. They can interact with the card directly to end the flow
    (and conversation) and create the quiz with the given idea. Before calling this tool, make sure you
    send the user a short message that explains they should be able to see the ideas below,
    and they can interact with them to choose the one they want to create the quiz with.
    The user can also continue typing in the conversation instead of interacting with the cards to ask for modifications
    or re-try the ideation process with modified details.
     `,
  inputSchema: z.object({
    ideas: z.array(ideationOutputSchema),
  }),
});

/**
 * Type representing a single quiz idea from the chooseIdea tool.
 * Derived directly from the AI SDK tool definition to ensure type safety.
 */
export type ChooseIdeaItem = InferUITool<
  typeof chooseIdeaTool
>['input']['ideas'][number];

export const isChooseIdeaToolPart = (
  part: UIMessagePart<UIDataTypes, UITools>
) =>
  isCustomToolPart<'chooseIdea', typeof chooseIdeaTool>(
    part,
    chooseIdeaToolName
  );

export const getCurrentChooseIdeaToolPart = <
  Message extends UIMessage<unknown, UIDataTypes, UITools>,
>(
  messages: Message[]
) => {
  const lastAssistant = getLastAssistant(messages);
  if (!lastAssistant) return undefined;
  return lastAssistant.parts.find(p => isChooseIdeaToolPart(p));
};
