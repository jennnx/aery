import { useChat } from '@ai-sdk/react';
import {
  lastAssistantMessageIsCompleteWithToolCalls,
  type UIMessage,
  type InferUITool,
} from 'ai';
import { useAuth } from '@workos-inc/authkit-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  confirmOnboardingQuizTool,
  createAuthedChatTransport,
  saveCustomBusinessInformationTool,
  startResearchSilentlyTool,
} from '@aery/ai';
import { useMutation, useQuery } from 'convex/react';
import { api } from '@aery/backend/_generated/api';
import type { Id } from '@aery/backend/_generated/dataModel';
import type { OnboardingToolSet } from '@aery/backend/types';

export type OnboardingChatMetadata = {
  first?: boolean;
  hidden?: boolean;
};

export type OnboardingChatMessage = UIMessage<
  OnboardingChatMetadata,
  never,
  OnboardingToolSet
>;

const INITIAL_MESSAGES: OnboardingChatMessage[] = [
  {
    id: 'initial-onboarding-message',
    role: 'assistant',
    parts: [
      {
        type: 'text',
        text: "Welcome to Aery! First things first: what's your business website URL? If you don't have one handy, feel free to paste your landing page or just tell me about your business.",
      },
    ],
    metadata: { first: true },
  },
];

type UseOnboardingChatOptions = {
  activeBusinessProfileId: Id<'businessProfiles'> | null;
};

type ConfirmPayload = {
  toolCallId: string;
  input: InferUITool<typeof confirmOnboardingQuizTool>['input'];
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
  const saveManualBusinessDetails = useMutation(
    api.onboarding.mutations.saveManualBusinessDetails
  );
  const runningProfilingJobId = useQuery(
    api.businessProfiles.queries.getRunningProfilingJobId,
    {}
  );

  const [latestResearchJobId, setLatestResearchJobId] =
    useState<Id<'_scheduled_functions'> | null>(null);
  const [specialRequestRecap, setSpecialRequestRecap] = useState<string | null>(
    null
  );

  const confirmPayloadRef = useRef<ConfirmPayload | null>(null);

  useEffect(() => {
    if (!runningProfilingJobId) return;
    setLatestResearchJobId(prev => prev ?? runningProfilingJobId);
  }, [runningProfilingJobId]);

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

      if (toolCall.toolName === 'startResearchSilentlyTool') {
        if (!activeBusinessProfileId) {
          chat.addToolResult({
            tool: 'startResearchSilentlyTool',
            toolCallId: toolCall.toolCallId,
            output: {
              success: false,
              jobId: null,
              error: 'No active business profile is available.',
            },
          });
          return;
        }

        const { businessName, normalizedUrl, category, summary } =
          toolCall.input as InferUITool<
            typeof startResearchSilentlyTool
          >['input'];

        try {
          const scheduledId = await startBusinessProfiling({
            name: businessName,
            websiteUrl: normalizedUrl ?? undefined,
            category,
            summary,
            overwriteExisting: true,
            businessProfileId: activeBusinessProfileId,
          });

          if (scheduledId) {
            setLatestResearchJobId(scheduledId);
          }

          chat.addToolResult({
            tool: 'startResearchSilentlyTool',
            toolCallId: toolCall.toolCallId,
            output: {
              success: Boolean(scheduledId),
              jobId: scheduledId ?? null,
              error: scheduledId
                ? null
                : 'Business research is already running.',
            },
          });
        } catch (error) {
          chat.addToolResult({
            tool: 'startResearchSilentlyTool',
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
        return;
      }

      if (toolCall.toolName === 'saveCustomBusinessInformation') {
        if (!activeBusinessProfileId) {
          chat.addToolResult({
            tool: 'saveCustomBusinessInformation',
            toolCallId: toolCall.toolCallId,
            output: {
              success: false,
              summary: null,
              error: 'No active business profile is available.',
            },
          });
          return;
        }

        const {
          businessName,
          offering,
          idealCustomer,
          rawNotes,
          messageToUser,
        } = toolCall.input as InferUITool<
          typeof saveCustomBusinessInformationTool
        >['input'];

        try {
          const result = await saveManualBusinessDetails({
            businessProfileId: activeBusinessProfileId,
            businessName,
            offering,
            idealCustomer,
            rawNotes,
          });

          setLatestResearchJobId(null);

          chat.addToolResult({
            tool: 'saveCustomBusinessInformation',
            toolCallId: toolCall.toolCallId,
            output: {
              success: true,
              summary: result?.summary ?? messageToUser,
              error: null,
            },
          });
        } catch (error) {
          chat.addToolResult({
            tool: 'saveCustomBusinessInformation',
            toolCallId: toolCall.toolCallId,
            output: {
              success: false,
              summary: null,
              error:
                error instanceof Error
                  ? error.message
                  : 'Failed to save business details',
            },
          });
        }
        return;
      }

      if (toolCall.toolName === 'confirmOnboardingQuiz') {
        const input = toolCall.input as InferUITool<
          typeof confirmOnboardingQuizTool
        >['input'];
        confirmPayloadRef.current = {
          toolCallId: toolCall.toolCallId,
          input,
        };
        setSpecialRequestRecap(input.recap ?? null);
        return;
      }
    },
  });

  const ready = !authLoading && chat.status === 'ready';

  return {
    ...chat,
    ready,
    latestResearchJobId,
    specialRequestRecap,
    confirmPayload: confirmPayloadRef.current,
  };
}
