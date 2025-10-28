import {
  type confirmOnboardingQuizTool,
  createAuthedChatTransport,
  type saveCustomBusinessInformationTool,
  type startResearchSilentlyTool,
  startResearchSilentlyToolName,
} from '@aery/ai';
import { api } from '@aery/backend/_generated/api';
import type { Id } from '@aery/backend/_generated/dataModel';
import type { OnboardingToolSet } from '@aery/backend/types';
import { useChat } from '@ai-sdk/react';
import { useAuth } from '@workos-inc/authkit-react';
import { type InferUITool, lastAssistantMessageIsCompleteWithToolCalls, type UIMessage } from 'ai';
import { useAction, useMutation } from 'convex/react';
import { useMemo, useRef, useState, useEffect } from 'react';

export type OnboardingChatMetadata = {
  first?: boolean;
  hidden?: boolean;
};

export type OnboardingChatMessage = UIMessage<OnboardingChatMetadata, never, OnboardingToolSet>;

const INITIAL_MESSAGES: OnboardingChatMessage[] = [
  {
    id: 'initial-onboarding-message',
    role: 'assistant',
    parts: [
      {
        type: 'text',
        text: "Welcome to Aery! First things first: what's your business website URL? If you don't have one, let me know.",
      },
    ],
    metadata: { first: true },
  },
];

type UseOnboardingChatOptions = {
  activeBusinessProfileId: Id<'businessProfiles'> | null;
  testMode?: boolean;
};

type ConfirmPayload = {
  toolCallId: string;
  input: InferUITool<typeof confirmOnboardingQuizTool>['input'];
};

export function useOnboardingChat({
  activeBusinessProfileId,
  testMode = false,
}: UseOnboardingChatOptions) {
  const { getAccessToken, isLoading: authLoading } = useAuth();

  const base = import.meta.env?.VITE_CONVEX_REQUEST_URL as string | undefined;
  if (!base) throw new Error('VITE_CONVEX_REQUEST_URL is missing. Set it.');

  const startBusinessProfiling = useMutation(api.businessProfiles.mutations.startBusinessProfiling);
  const saveManualBusinessDetails = useMutation(api.onboarding.mutations.saveManualBusinessDetails);
  const saveManualProfilingAction = useAction(api.businessProfiles.actions.saveManualProfiling);

  const [businessProfilingJobId, setBusinessProfilingJobId] =
    useState<Id<'_scheduled_functions'> | null>(null);

  const [specialRequests, setSpecialRequests] = useState<string | null>(null);

  const confirmPayloadRef = useRef<ConfirmPayload | null>(null);
  const messagesRef = useRef<OnboardingChatMessage[]>(INITIAL_MESSAGES);

  const transport = useMemo(
    () =>
      createAuthedChatTransport({
        baseUrl: base,
        path: '/onboarding/chat',
        getAccessToken,
      }),
    [getAccessToken]
  );

  const chat = useChat<OnboardingChatMessage>({
    transport,
    messages: INITIAL_MESSAGES,
    sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithToolCalls,
    async onToolCall({ toolCall }) {
      if (toolCall.dynamic) return;

      if (toolCall.toolName === startResearchSilentlyToolName) {
        // Should never happen, but just in case.
        if (!activeBusinessProfileId) {
          chat.addToolResult({
            tool: 'startResearchSilentlyTool',
            toolCallId: toolCall.toolCallId,
            output: {
              success: false,
              jobId: null,
              error: 'Error starting research: No active business profile is available.',
            },
          });
          return;
        }

        const { businessName, normalizedUrl, category, summary } = toolCall.input as InferUITool<
          typeof startResearchSilentlyTool
        >['input'];

        try {
          const scheduledId = await startBusinessProfiling({
            name: businessName,
            websiteUrl: normalizedUrl,
            category,
            summary,
            overwriteExisting: testMode ? null : true,
            businessProfileId: testMode ? undefined : activeBusinessProfileId,
          });

          if (scheduledId) {
            setBusinessProfilingJobId(scheduledId);
          }

          chat.addToolResult({
            tool: 'startResearchSilentlyTool',
            toolCallId: toolCall.toolCallId,
            output: {
              success: Boolean(scheduledId),
              jobId: scheduledId ?? null,
              error: scheduledId ? null : 'Business research is already running.',
            },
          });
        } catch (error) {
          chat.addToolResult({
            tool: 'startResearchSilentlyTool',
            toolCallId: toolCall.toolCallId,
            output: {
              success: false,
              jobId: null,
              error: error instanceof Error ? error.message : 'Failed to start research',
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

        const { businessName, offering, idealCustomer, rawNotes, messageToUser } =
          toolCall.input as InferUITool<typeof saveCustomBusinessInformationTool>['input'];

        try {
          const result = await saveManualBusinessDetails({
            businessProfileId: activeBusinessProfileId,
            businessName,
            offering,
            idealCustomer,
            rawNotes,
          });

          setBusinessProfilingJobId(null);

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
              error: error instanceof Error ? error.message : 'Failed to save business details',
            },
          });
        }
        return;
      }

      if (toolCall.toolName === 'confirmOnboardingQuiz') {
        const input = toolCall.input as InferUITool<typeof confirmOnboardingQuizTool>['input'];
        confirmPayloadRef.current = {
          toolCallId: toolCall.toolCallId,
          input,
        };
        // Pass on the special requests from the current dialog to the quiz generation in the next screen
        setSpecialRequests(input.specialRequests ?? '');
        return;
      }

      if (toolCall.toolName === 'completeManualProfiling') {
        // Thorough manual profiling: extract full research from conversation into current profile
        if (!activeBusinessProfileId) {
          chat.addToolResult({
            tool: 'completeManualProfiling',
            toolCallId: toolCall.toolCallId,
            output: {
              success: false,
              error: 'No active business profile is available.',
            },
          });
          return;
        }

        try {
          await saveManualProfilingAction({
            conversationHistory: messagesRef.current,
            businessProfileId: activeBusinessProfileId,
          });

          chat.addToolResult({
            tool: 'completeManualProfiling',
            toolCallId: toolCall.toolCallId,
            output: { success: true },
          });
        } catch (error) {
          chat.addToolResult({
            tool: 'completeManualProfiling',
            toolCallId: toolCall.toolCallId,
            output: {
              success: false,
              error: error instanceof Error ? error.message : 'Failed to save business profile',
            },
          });
        }
        return;
      }
    },
  });

  useEffect(() => {
    messagesRef.current = chat.messages;
  }, [chat.messages]);

  const ready = !authLoading && chat.status === 'ready';

  return {
    ...chat,
    ready,
    businessProfilingJobId,
    specialRequests,
    confirmPayload: confirmPayloadRef.current,
  };
}
