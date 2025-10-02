import {
  tool,
  type UIDataTypes,
  type UIMessage,
  type UIMessagePart,
  type UITools,
} from 'ai';
import { z } from 'zod';
import { getLastAssistant, isCustomToolPart } from '../../utils';

export const confirmOnboardingQuizToolName = 'confirmOnboardingQuiz' as const;

export const confirmOnboardingQuizTool = tool({
  description:
    'Display a single confirmation button labeled “Let’s go!” so the user can start quiz creation once they are ready.',
  inputSchema: z.object({
    shortMessage: z
      .string()
      .describe(
        'Brief prompt shown above the confirmation button (e.g. “Got it. Ready to start the quiz?”).'
      ),
    recap: z
      .string()
      .optional()
      .describe(
        'Optional quick recap of special requests that will be shown alongside the CTA.'
      ),
  }),
  outputSchema: z.object({
    confirmed: z.boolean(),
  }),
});

export const isConfirmOnboardingQuizPart = (
  part: UIMessagePart<UIDataTypes, UITools>
) =>
  isCustomToolPart<
    typeof confirmOnboardingQuizToolName,
    typeof confirmOnboardingQuizTool
  >(part, confirmOnboardingQuizToolName);

export const getCurrentConfirmOnboardingQuizPart = <
  Message extends UIMessage<unknown, UIDataTypes, UITools>,
>(
  messages: Message[]
) => {
  const lastAssistant = getLastAssistant(messages);
  if (!lastAssistant) return undefined;
  return lastAssistant.parts.find(p => isConfirmOnboardingQuizPart(p));
};
