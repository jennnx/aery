import { useState, useCallback, useRef, useEffect, Fragment } from 'react';
import {
  Conversation,
  ConversationContent,
  ConversationScrollButton,
} from '@aery/ui/components/ai-elements/conversation';
import {
  PromptInput,
  PromptInputActions,
  PromptInputAction,
  PromptInputTextarea,
  type PromptInputHandle,
} from '@aery/ui/components/prompt-input';
import { Button } from '@aery/ui/components/button';
import { ArrowUp } from 'lucide-react';
import { Loader } from '@aery/ui/components/loader';
import { LightRays } from '@aery/ui/components/light-rays';
import { renderMessage } from '@aery/ai/ui';
import { useOnboardingChat } from '@/feature/onboarding/hooks/use-onboarding-chat';
import { AssistantMessage } from '@aery/quiz-ui/components/message';
import { useAuthState } from '@/hooks/use-auth-state';
import { toast } from '@aery/ui/components/sonner';
import type { ChooseIdeaItem } from '@aery/ai/ui';
import { useNavigate } from 'react-router';
import { useMutation, useQuery } from 'convex/react';
import { api } from '@aery/backend/_generated/api';

export function OnboardingChat() {
  const [inputValue, setInputValue] = useState('');
  const promptInputRef = useRef<PromptInputHandle>(null);

  const { activeBusinessProfileId, activeBusinessProfile } = useAuthState();

  const {
    messages,
    sendMessage,
    ready,
    status,
    profilingJobId,
    ideationStatus,
  } = useOnboardingChat({
    activeBusinessProfileId,
    activeBusinessProfile,
  });

  const previousJobId = useRef<string | null>(null);
  const completedJobIds = useRef<Set<string>>(new Set());
  const navigate = useNavigate();
  const startQuizCreation = useMutation(
    api.quizzes.mutations.startQuizCreation
  );
  const runningQuizJobId = useQuery(
    api.quizzes.queries.getRunningQuizCreationJobId,
    {}
  );
  const lastQuizResult = useQuery(
    api.quizzes.queries.getLastQuizCreationResult,
    {}
  );
  const [creating, setCreating] = useState(false);

  const ideationBlocking =
    ideationStatus === 'waiting-research' || ideationStatus === 'running';

  useEffect(() => {
    if (profilingJobId === undefined) return;

    const prev = previousJobId.current;
    const next = profilingJobId ?? null;

    if (!prev && next) {
      toast.info(
        'Business research started. This usually takes about a minute.'
      );
    }

    if (prev && !next && !completedJobIds.current.has(prev)) {
      completedJobIds.current.add(prev);
      toast.success('Business research finished.');

      const payload = {
        event: 'business_research_complete' as const,
        jobId: prev,
        businessProfileId: activeBusinessProfile?._id ?? null,
        summary: activeBusinessProfile?.summary ?? null,
        name: activeBusinessProfile?.name ?? null,
      };

      if (ideationStatus !== 'waiting-research') {
        void sendMessage({
          text: `<AUTOMATED_MESSAGE>${JSON.stringify(payload)}`,
          metadata: {
            hidden: true,
            automated: true,
            researchFinishedAlert: {
              jobId: prev,
              businessProfileId: payload.businessProfileId,
              summary: payload.summary,
              name: payload.name,
            },
          },
        });
      }
    }

    previousJobId.current = next;
  }, [
    profilingJobId,
    activeBusinessProfile?._id,
    activeBusinessProfile?.name,
    activeBusinessProfile?.summary,
    sendMessage,
    ideationStatus,
  ]);

  // When a quiz creation finishes, navigate to editor
  useEffect(() => {
    if (creating && !runningQuizJobId && lastQuizResult?.quizId) {
      setCreating(false);
      toast.success('Quiz created');
      navigate(`/quiz/${lastQuizResult.quizId}/edit`);
    }
  }, [creating, runningQuizJobId, lastQuizResult, navigate]);

  const handleCreateFromIdea = useCallback(
    async (idea: ChooseIdeaItem) => {
      if (!activeBusinessProfileId) {
        toast.error('No active business profile');
        return;
      }
      if (creating || runningQuizJobId) return;
      try {
        setCreating(true);
        const scheduled = await startQuizCreation({
          businessProfileId: activeBusinessProfileId,
          idea: {
            ideaName: idea.ideaName,
            ideaOneLiner: idea.ideaOneLiner,
            ideaFullDescription: idea.ideaFullDescription,
            ideaSupportingStat: idea.ideaSupportingStat,
            ideaSlot: idea.ideaSlot,
          },
        });
        if (!scheduled) {
          setCreating(false);
          toast.info('Quiz creation already in progress');
        }
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
      } catch (_error) {
        setCreating(false);
        toast.error('Failed to start quiz creation');
      }
    },
    [activeBusinessProfileId, creating, runningQuizJobId, startQuizCreation]
  );

  useEffect(() => {
    promptInputRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!ideationBlocking && ready) {
      promptInputRef.current?.focus();
    }
  }, [ideationBlocking, ready]);

  const handleSubmit = useCallback(async () => {
    const msg = inputValue.trim();
    if (msg.length === 0) return;
    if (ideationBlocking) return;

    setInputValue('');
    await sendMessage({ text: msg });
    promptInputRef.current?.focus();
  }, [sendMessage, inputValue, ideationBlocking]);

  return (
    <div className="flex h-full min-h-0 flex-col">
      <LightRays />

      {/* Header with Aery logo */}
      <div className="border-border/60 flex flex-shrink-0 items-center border-b px-6 py-4">
        <img src="/aery_logo_text.svg" alt="Aery" className="h-24 w-auto" />
      </div>

      {/* Chat container */}
      <div className="flex min-h-0 flex-1 flex-col pb-8">
        <Conversation className="min-h-0 w-full flex-1 overflow-y-auto">
          <ConversationContent className="mx-auto flex w-full max-w-4xl flex-col gap-4 px-4 sm:px-6 lg:px-8">
            {messages.map(message => {
              const researchAlert = message.metadata?.researchFinishedAlert;
              if (researchAlert) {
                const isActiveProfileMatch =
                  researchAlert.businessProfileId &&
                  activeBusinessProfile?._id ===
                    researchAlert.businessProfileId;
                const summary =
                  researchAlert.summary ??
                  (isActiveProfileMatch
                    ? (activeBusinessProfile?.summary ?? null)
                    : null);
                const businessName =
                  researchAlert.name ??
                  (isActiveProfileMatch
                    ? (activeBusinessProfile?.name ?? null)
                    : null);

                return (
                  <Fragment key={message.id}>
                    <ResearchCompleteCard
                      businessName={businessName}
                      summary={summary}
                    />
                  </Fragment>
                );
              }

              return (
                <Fragment key={message.id}>
                  {renderMessage(message, {
                    assistantLogoSrc: '/aery_logo.webp',
                    variant: 'status',
                    onboardingIdeationState: ideationStatus,
                    onCreate: handleCreateFromIdea,
                  })}
                </Fragment>
              );
            })}
            {status === 'submitted' && (
              <AssistantMessage
                messageContentClassName="mt-1"
                message={<Loader variant="loading-dots" text="Thinking" />}
                assistantLogoSrc="/aery_logo.webp"
              />
            )}
          </ConversationContent>
          <ConversationScrollButton />
        </Conversation>

        {/* Input component */}
        <div className="mx-auto w-full max-w-4xl flex-shrink-0 px-4 sm:px-6 lg:px-8">
          {creating ? (
            <div className="border-border/60 bg-muted/60 mb-3 rounded-md border px-4 py-2">
              <div className="text-muted-foreground flex items-center gap-2 text-sm">
                <Loader size="sm" variant="wave" />
                <span>
                  Generating your quiz. This usually takes a few seconds.
                </span>
              </div>
            </div>
          ) : null}
          {profilingJobId ? (
            <div className="border-border/60 bg-muted/60 mb-3 rounded-md border px-4 py-2">
              <div className="text-muted-foreground flex items-center gap-2 text-sm">
                <Loader size="sm" variant="wave" />
                <span>
                  We&apos;re researching your business in the background. Feel
                  free to keep chatting—this typically wraps up in about a
                  minute.
                </span>
              </div>
            </div>
          ) : null}
          {ideationStatus === 'waiting-research' ? (
            <div className="border-border/60 mb-3 rounded-md border bg-amber-50/80 px-4 py-2 dark:bg-amber-500/10">
              <div className="flex items-center gap-2 text-sm text-amber-700 dark:text-amber-200">
                <Loader size="sm" variant="wave" />
                <span>
                  Wrapping up the research so I can kick off ideation. You can
                  sit tight—brainstorming will start automatically.
                </span>
              </div>
            </div>
          ) : ideationStatus === 'running' ? (
            <div className="border-border/60 bg-muted/60 mb-3 rounded-md border px-4 py-2">
              <div className="text-muted-foreground flex items-center gap-2 text-sm">
                <Loader size="sm" variant="wave" />
                <span>
                  Drafting tailored quiz ideas right now. This takes about a
                  minute—thanks for your patience!
                </span>
              </div>
            </div>
          ) : null}
          <PromptInput
            ref={promptInputRef}
            className="flex-shrink-0"
            onSubmit={handleSubmit}
            value={inputValue}
            onValueChange={setInputValue}
          >
            <PromptInputTextarea disabled={!ready || ideationBlocking} />
            <PromptInputActions className="justify-end pt-2">
              <PromptInputAction tooltip="Send Message" side="top">
                <Button
                  size="icon"
                  variant="default"
                  className="rounded-full"
                  type="button"
                  onClick={handleSubmit}
                  disabled={!ready || ideationBlocking}
                >
                  <ArrowUp />
                </Button>
              </PromptInputAction>
            </PromptInputActions>
          </PromptInput>
        </div>
      </div>
    </div>
  );
}

function ResearchCompleteCard({
  businessName,
  summary,
}: {
  businessName: string | null;
  summary: string | null;
}) {
  return (
    <div className="ml-11">
      <div className="border-border/60 bg-background/80 rounded-lg border p-4 shadow-sm">
        <div className="space-y-2 text-sm">
          <p className="font-semibold">Business research ready</p>
          <p className="text-muted-foreground">
            We&apos;ve finished profiling {businessName ?? 'your business'}.
          </p>
          {summary ? (
            <p className="text-foreground/90 leading-relaxed">{summary}</p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
