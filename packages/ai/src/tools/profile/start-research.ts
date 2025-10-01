import {
  tool,
  type UIDataTypes,
  type UIMessage,
  type UIMessagePart,
  type UITools,
} from 'ai';
import { z } from 'zod';
import { isCustomToolPart, getLastAssistant } from '../../utils';

export const businessCategories = z
  .enum(['saas', 'e-commerce', 'services', 'other'])
  .describe('The best-fitting category for the business.');

export const startResearchToolName = 'startResearchTool' as const;

// Minimal, UI-agnostic terminal tool to mark the profiling flow as finished.
// The agent calls this after the user confirms the detected business.
export const startResearchTool = tool({
  description:
    'Display a "Start Research" CTA on the screen for the user to confirm the kickoff.',
  inputSchema: z.object({
    messageToUser: z
      .string()
      .describe(
        'The message to the user, which will be shown above the Start Research CTA.'
      ),
    businessName: z.string().describe('The name of the business.'),
    summary: z.string().describe('One-sentence summary of the business.'),
    normalizedUrl: z
      .union([
        z.string(),
        z.null(),
      ])
      .describe(
        'Fully valid URL of the business when available (e.g. https://www.google.com). Null when no URL was provided.'
      ),
    category: businessCategories,
  }),
  outputSchema: z.object({
    success: z
      .boolean()
      .describe('Whether the user clicked the CTA button or not'),
    jobId: z
      .string()
      .nullable()
      .describe(
        'The job id of the profiling job the user can reference to track the progress of the profiling process'
      ),
    error: z
      .string()
      .nullable()
      .describe('The error message if the job failed to start'),
  }),
});

export const isStartResearchPart = (
  part: UIMessagePart<UIDataTypes, UITools>
) =>
  isCustomToolPart<'startResearchTool', typeof startResearchTool>(
    part,
    startResearchToolName
  );

export const getCurrentStartResearchToolPart = <
  Message extends UIMessage<unknown, UIDataTypes, UITools>,
>(
  messages: Message[]
) => {
  const lastAssistant = getLastAssistant(messages);
  if (!lastAssistant) return undefined;
  return lastAssistant.parts.find(p => isStartResearchPart(p));
};
