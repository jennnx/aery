import {
  tool,
  type UIDataTypes,
  type UIMessage,
  type UIMessagePart,
  type UITools,
} from 'ai';
import { z } from 'zod';
import { isCustomToolPart, getLastAssistant } from '../../utils';
import { businessCategories } from './start-research';

export const startResearchSilentlyToolName =
  'startResearchSilentlyTool' as const;

// Silent version of the start research tool for onboarding flow.
// Does not display a CTA or message to the user - just kicks off the research in the background.
export const startResearchSilentlyTool = tool({
  description:
    'Silently start business research in the background without showing any UI to the user.',
  inputSchema: z.object({
    businessName: z.string().describe('The name of the business.'),
    summary: z.string().describe('One-sentence summary of the business.'),
    normalizedUrl: z
      .union([z.string(), z.null()])
      .describe(
        'Fully valid URL of the business when available (e.g. https://www.google.com).'
      ),
    category: businessCategories,
  }),
  outputSchema: z.object({
    success: z
      .boolean()
      .describe('Whether the research job started successfully or not'),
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

export const isStartResearchSilentlyPart = (
  part: UIMessagePart<UIDataTypes, UITools>
) =>
  isCustomToolPart<
    'startResearchSilentlyTool',
    typeof startResearchSilentlyTool
  >(part, startResearchSilentlyToolName);

export const getCurrentStartResearchSilentlyToolPart = <
  Message extends UIMessage<unknown, UIDataTypes, UITools>,
>(
  messages: Message[]
) => {
  const lastAssistant = getLastAssistant(messages);
  if (!lastAssistant) return undefined;
  return lastAssistant.parts.find(p => isStartResearchSilentlyPart(p));
};
