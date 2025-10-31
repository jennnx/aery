import type { Tool, UIDataTypes, UIMessage, UIMessagePart, UITools } from 'ai';
import { getLastAssistant, isCustomToolPart } from '../../utils';

// TOOL IMPLEMENTATION is colocated with the business logic in the backend package

export const requestConfirmChangesFromUserToolName = 'requestConfirmChangesFromUser' as const;

export const isRequestConfirmChangesFromUserPart = (part: UIMessagePart<UIDataTypes, UITools>) =>
  isCustomToolPart<'requestConfirmChangesFromUser', Tool>(
    part,
    requestConfirmChangesFromUserToolName
  );

export const getCurrentRequestConfirmChangesFromUserPart = <
  Message extends UIMessage<unknown, UIDataTypes, UITools>,
>(
  messages: Message[]
) => {
  const lastAssistant = getLastAssistant(messages);
  if (!lastAssistant) return;
  return lastAssistant.parts.find(isRequestConfirmChangesFromUserPart);
};
