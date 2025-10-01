import { useChat } from '@ai-sdk/react';
import {
  lastAssistantMessageIsCompleteWithToolCalls,
  type UIMessage,
} from 'ai';
import { useAuth } from '@workos-inc/authkit-react';
import { useMemo } from 'react';
import { createAuthedChatTransport, startResearchTool } from '@aery/ai';
import { useMutation } from 'convex/react';
import { api } from '@aery/backend/_generated/api';
import type { Id } from '@aery/backend/_generated/dataModel';
import type { InferUITool } from 'ai';

type ResearchFinishedMetadata = {
  jobId: string;
  businessProfileId: Id<'businessProfiles'> | null;
  summary: string | null;
  name: string | null;
};

type OnboardingChatMetadata = {
  first?: boolean;
  hidden?: boolean;
  automated?: boolean;
  researchFinishedAlert?: ResearchFinishedMetadata;
};

export type OnboardingChatMessage = UIMessage<
  OnboardingChatMetadata,
  never,
  never
>;

const INITIAL_MESSAGES: OnboardingChatMessage[] = [
  {
    id: 'initial-onboarding-message',
    role: 'assistant',
    parts: [
      {
        type: 'text',
        text:
          "Welcome to Aery! First things first: what's your business website URL? If you don't have one handy, feel free to paste your landing page or just tell me about your business.",
      },
    ],
    metadata: { first: true },
  },
];

type UseOnboardingChatOptions = {
  activeBusinessProfileId: Id<'businessProfiles'> | null;
};

export function useOnboardingChat({
  activeBusinessProfileId,
}: UseOnboardingChatOptions) {
  const { getAccessToken, isLoading: authLoading } = useAuth();

  const base = import.meta.env?.VITE_CONVEX_REQUEST_URL as string | undefined;
  if (!base) throw new Error('VITE_CONVEX_REQUEST_URL is missing. Set it.');

  const startBusinessProfiling = useMutation(
    api.businessProfiles.mutations.startBusinessProfiling
  );

  const transport = useMemo(
    () =>
      createAuthedChatTransport({
        baseUrl: base,
        path: '/onboarding/chat',
        getAccessToken,
      }),
    [base, getAccessToken]
  );

  const chat = useChat<OnboardingChatMessage>({
    transport,
    messages: INITIAL_MESSAGES,
    sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithToolCalls,
    async onToolCall({ toolCall }) {
      if (toolCall.dynamic) return;

      if (toolCall.toolName === 'startResearchTool') {
        try {
          if (!activeBusinessProfileId) {
            throw new Error('No active business profile to overwrite');
          }

          const {
            businessName,
            normalizedUrl,
            category,
            summary,
          } = toolCall.input as InferUITool<typeof startResearchTool>['input'];

          const scheduledId = await startBusinessProfiling({
            name: businessName,
            websiteUrl: normalizedUrl ?? undefined,
            category,
            summary,
            overwriteExisting: true,
            businessProfileId: activeBusinessProfileId,
          });

          if (!scheduledId) {
            chat.addToolResult({
              tool: 'startResearchTool',
              toolCallId: toolCall.toolCallId,
              output: {
                success: false,
                jobId: null,
                error:
                  'Business research is already running. I’ll keep you posted when it finishes.',
              },
            });
            return;
          }

          chat.addToolResult({
            tool: 'startResearchTool',
            toolCallId: toolCall.toolCallId,
            output: {
              success: true,
              jobId: scheduledId,
              error: null,
            },
          });
        } catch (error) {
          chat.addToolResult({
            tool: 'startResearchTool',
            toolCallId: toolCall.toolCallId,
            output: {
              success: false,
              jobId: null,
              error:
                error instanceof Error
                  ? error.message
                  : 'Failed to start research',
            },
          });
        }
      }
    },
  });

  const ready = !authLoading && chat.status === 'ready';

  return { ...chat, ready };
}
