import {
  tool,
  type UIDataTypes,
  type UIMessage,
  type UIMessagePart,
  type UITools,
} from 'ai';
import { z } from 'zod';
import { ideationOutputSchemaV3 } from '../new-quiz/start-ideation';
import { getLastAssistant, isCustomToolPart } from '../../utils';

export const startOnboardingIdeationToolName =
  'startOnboardingIdeation' as const;

export const startOnboardingIdeationTool = tool({
  description:
    "Kick off Aery's onboarding brainstorm. Call this after business research has started and you've gathered the user's high-level goals or preferences. The UI will wait for research to finish before running ideation and will present the resulting quiz ideas automatically.",
  inputSchema: z.object({
    messageToUser: z
      .string()
      .describe(
        'Short confirmation message displayed to the user before ideation begins.'
      ),
    details: z
      .string()
      .describe(
        'Concise summary of what the user is looking for (goals, audience emphasis, tone, etc.). This is passed directly into the ideation engine.'
      ),
  }),
  outputSchema: z.object({
    success: z.boolean(),
    ideas: z.array(ideationOutputSchemaV3).nullable(),
    error: z.string().nullable(),
  }),
});

export const isStartOnboardingIdeationPart = (
  part: UIMessagePart<UIDataTypes, UITools>
) =>
  isCustomToolPart<
    typeof startOnboardingIdeationToolName,
    typeof startOnboardingIdeationTool
  >(part, startOnboardingIdeationToolName);

export const getCurrentStartOnboardingIdeationToolPart = <
  Message extends UIMessage<unknown, UIDataTypes, UITools>,
>(
  messages: Message[]
) => {
  const lastAssistant = getLastAssistant(messages);
  if (!lastAssistant) return undefined;
  return lastAssistant.parts.find(p => isStartOnboardingIdeationPart(p));
};
