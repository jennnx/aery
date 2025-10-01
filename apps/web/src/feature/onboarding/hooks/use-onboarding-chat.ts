import { useChat } from '@ai-sdk/react';
import {
  lastAssistantMessageIsCompleteWithToolCalls,
  type UIMessage,
} from 'ai';
import { useAuth } from '@workos-inc/authkit-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  createAuthedChatTransport,
  ideationOutputSchema,
  startOnboardingIdeationTool,
  startResearchTool,
} from '@aery/ai';
import { useAction, useMutation, useQuery } from 'convex/react';
import { api } from '@aery/backend/_generated/api';
import type { Doc, Id } from '@aery/backend/_generated/dataModel';
import type { InferUITool } from 'ai';
import type { OnboardingToolSet } from '@aery/backend/types';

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

type IdeationStatus = 'idle' | 'waiting-research' | 'running';

type PendingIdeationCall = {
  toolCallId: string;
  details: string;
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
  activeBusinessProfile: Doc<'businessProfiles'> | null;
};

export function useOnboardingChat({
  activeBusinessProfileId,
  activeBusinessProfile,
}: UseOnboardingChatOptions) {
  const { getAccessToken, isLoading: authLoading } = useAuth();

  const base = import.meta.env?.VITE_CONVEX_REQUEST_URL as string | undefined;
  if (!base) throw new Error('VITE_CONVEX_REQUEST_URL is missing. Set it.');

  const startBusinessProfiling = useMutation(
    api.businessProfiles.mutations.startBusinessProfiling
  );
  const ideateQuiz = useAction(api.quizIdeas.actions.ideateQuiz);
  const profilingJobId = useQuery(
    api.businessProfiles.queries.getRunningProfilingJobId,
    {}
  );

  const [ideationStatus, setIdeationStatus] = useState<IdeationStatus>('idle');

  const pendingIdeationRef = useRef<PendingIdeationCall | null>(null);
  const hasResearchStartedRef = useRef<boolean>(
    Boolean(activeBusinessProfile?.summary && activeBusinessProfile?.research)
  );

  const researchReady = Boolean(
    activeBusinessProfile?.summary && activeBusinessProfile?.research
  );

  useEffect(() => {
    if (researchReady) {
      hasResearchStartedRef.current = true;
    }
  }, [researchReady]);

  useEffect(() => {
    if (profilingJobId) {
      hasResearchStartedRef.current = true;
    }
  }, [profilingJobId]);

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

          const { businessName, normalizedUrl, category, summary } =
            toolCall.input as InferUITool<typeof startResearchTool>['input'];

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

          hasResearchStartedRef.current = true;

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
        return;
      }

      if (toolCall.toolName === 'startOnboardingIdeation') {
        if (ideationStatus !== 'idle') {
          chat.addToolResult({
            tool: 'startOnboardingIdeation',
            toolCallId: toolCall.toolCallId,
            output: {
              success: false,
              error:
                'Ideation is already in progress. Give me a moment to finish up.',
              ideas: null,
            },
          });
          return;
        }

        if (!hasResearchStartedRef.current) {
          chat.addToolResult({
            tool: 'startOnboardingIdeation',
            toolCallId: toolCall.toolCallId,
            output: {
              success: false,
              error:
                'Start business research first, then I can brainstorm quiz ideas.',
              ideas: null,
            },
          });
          return;
        }

        const { details } = toolCall.input as InferUITool<
          typeof startOnboardingIdeationTool
        >['input'];

        pendingIdeationRef.current = {
          toolCallId: toolCall.toolCallId,
          details,
        };

        if (researchReady) {
          setIdeationStatus('running');
        } else {
          setIdeationStatus('waiting-research');
        }
      }
    },
  });

  const addToolResult = chat.addToolResult;

  const executeIdeation = useCallback(async () => {
    const pending = pendingIdeationRef.current;
    if (!pending) {
      setIdeationStatus('idle');
      return;
    }

    if (!activeBusinessProfileId) {
      addToolResult({
        tool: 'startOnboardingIdeation',
        toolCallId: pending.toolCallId,
        output: {
          success: false,
          error:
            'No active business profile is available for ideation. Please try again.',
          ideas: null,
        },
      });
      pendingIdeationRef.current = null;
      setIdeationStatus('idle');
      return;
    }

    try {
      const result = await ideateQuiz({
        userRequests: pending.details,
        businessProfileId: activeBusinessProfileId,
      });

      if (result.error) {
        addToolResult({
          tool: 'startOnboardingIdeation',
          toolCallId: pending.toolCallId,
          output: {
            success: false,
            error: result.error,
            ideas: null,
          },
        });
        pendingIdeationRef.current = null;
        setIdeationStatus('idle');
        return;
      }

      if (!('object' in result)) {
        addToolResult({
          tool: 'startOnboardingIdeation',
          toolCallId: pending.toolCallId,
          output: {
            success: false,
            error: 'Unable to generate quiz ideas right now. Please try again.',
            ideas: null,
          },
        });
        pendingIdeationRef.current = null;
        setIdeationStatus('idle');
        return;
      }

      const parsedIdeas = result.object.map(idea =>
        ideationOutputSchema.parse(idea)
      );

      addToolResult({
        tool: 'startOnboardingIdeation',
        toolCallId: pending.toolCallId,
        output: {
          success: true,
          error: null,
          ideas: parsedIdeas,
        },
      });
    } catch (error) {
      addToolResult({
        tool: 'startOnboardingIdeation',
        toolCallId: pending.toolCallId,
        output: {
          success: false,
          error:
            error instanceof Error
              ? error.message
              : 'Failed to generate quiz ideas',
          ideas: null,
        },
      });
    } finally {
      pendingIdeationRef.current = null;
      setIdeationStatus('idle');
    }
  }, [activeBusinessProfileId, addToolResult, ideateQuiz]);

  useEffect(() => {
    if (ideationStatus !== 'waiting-research') return;
    if (!pendingIdeationRef.current) return;
    if (!researchReady) return;
    setIdeationStatus('running');
  }, [ideationStatus, researchReady]);

  useEffect(() => {
    if (ideationStatus !== 'running') return;
    void executeIdeation();
  }, [ideationStatus, executeIdeation]);

  const ready = !authLoading && chat.status === 'ready';

  return { ...chat, ready, profilingJobId, ideationStatus };
}
