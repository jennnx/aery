import type { Tool, UIDataTypes, UIMessage, UIMessagePart, UITools } from 'ai';
import { getLastAssistant, isCustomToolPart } from '../../utils';

export const readEntireQuizToolName = 'readEntireQuiz' as const;

export const isReadEntireQuizToolPart = (part: UIMessagePart<UIDataTypes, UITools>) =>
  isCustomToolPart<'readEntireQuiz', Tool>(part, readEntireQuizToolName);

export const getCurrentReadEntireQuizToolPart = <
  Message extends UIMessage<unknown, UIDataTypes, UITools>,
>(
  messages: Message[]
) => {
  const lastAssistant = getLastAssistant(messages);
  if (!lastAssistant) return;
  return lastAssistant.parts.find(isReadEntireQuizToolPart);
};
