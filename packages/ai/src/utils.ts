import type {
  InferUITool,
  Tool,
  ToolUIPart,
  UIDataTypes,
  UIMessage,
  UIMessagePart,
  UITools,
} from 'ai';

export const getLastAssistant = <Message extends UIMessage>(
  messages: Message[]
): Message | null => {
  const last = messages.at(-1);
  return last?.role === 'assistant' ? last : null;
};

/**
 * @param TOOL - The tool type to check for
 * @param part - The part to check
 * @param toolName - The name of the tool to check for
 * @returns
 */
export function isCustomToolPart<Name extends string, TOOL extends Tool>(
  part: UIMessagePart<UIDataTypes, UITools>,
  toolName: Name
): part is ToolUIPart<Record<Name, InferUITool<TOOL>>> {
  // We assume that the part is a tool part if it has a type that starts with "tool-"
  return part.type === `tool-${toolName}`;
}
