import { tool, type UIDataTypes, type UIMessage, type UIMessagePart, type UITools } from 'ai';
import { z } from 'zod';
import { getLastAssistant, isCustomToolPart } from '../../utils';

export const completeManualProfilingToolName = 'completeManualProfiling' as const;

// Client-side immediate tool to signal manual profiling is complete.
// The agent calls this when it has collected comprehensive business information through conversation.
// The conversation history will be automatically processed on the server to extract structured data.
export const completeManualProfilingTool = tool({
  description:
    "Signal that manual business profiling is complete. Takes no arguments - the entire conversation history will be automatically processed on the server to extract business information. ONLY use this when in the manual workflow (no URL path). Call this when you have comprehensive coverage of: business name, what they sell, who it's for, differentiators, brand voice, and category-specific details.",
  inputSchema: z.object({}),
});

export const isCompleteManualProfilingPart = (part: UIMessagePart<UIDataTypes, UITools>) =>
  isCustomToolPart<'completeManualProfiling', typeof completeManualProfilingTool>(
    part,
    completeManualProfilingToolName
  );

export const getCurrentCompleteManualProfilingToolPart = <
  Message extends UIMessage<unknown, UIDataTypes, UITools>,
>(
  messages: Message[]
) => {
  const lastAssistant = getLastAssistant(messages);
  if (!lastAssistant) return;
  return lastAssistant.parts.find(p => isCompleteManualProfilingPart(p));
};
