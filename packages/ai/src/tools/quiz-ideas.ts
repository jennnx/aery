import type { UIMessage } from 'ai';
import type { InputPolicyContext } from '../policies/types';
import { getLastAssistant } from '../utils';

// Duplicated here for typing clarity; backend defines the actual tool with the same name.
export const createQuizFromDetailsToolName =
  'createQuizFromDetailsTool' as const;

export const ruleBlockInputWhenCreateQuizConfirmVisible = <
  Message extends UIMessage,
>(
  ctx: InputPolicyContext<Message>
) => {
  const { messages } = ctx;
  const lastAssistant = getLastAssistant(messages);
  if (!lastAssistant) return false;

  const lastAssistantParts = lastAssistant.parts ?? [];
  return lastAssistantParts.some(
    part =>
      part.type === 'tool-createQuizFromDetailsTool' &&
      part.state === 'input-available'
  );
};
