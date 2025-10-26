import {
  createUrlCheckHandler,
  getCurrentMultipleChoiceTool,
  ruleBlockInputWhenUrlValidatorOpen,
  ruleBlockSubmitWhenUrlValidatorOpen,
  shouldAllowSubmit,
  shouldBlockInput,
  type startResearchTool,
} from '@aery/ai';
import { renderMessage } from '@aery/ai/ui';
import { api } from '@aery/backend/_generated/api';
import type { Id } from '@aery/backend/_generated/dataModel';
import { AssistantMessage } from '@aery/quiz-ui/components/message';
import {
  Conversation,
  ConversationContent,
  ConversationScrollButton,
} from '@aery/ui/components/ai-elements/conversation';
import { Loader } from '@aery/ui/components/loader';
import type { PromptInputHandle } from '@aery/ui/components/prompt-input';
import type { InferUITool } from 'ai';
import { useAction, useMutation, useQuery } from 'convex/react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { NewQuizInput } from '@/feature/new-quiz/components/new-quiz-input';
import { useJobStore } from '@/store/jobs';
import { useProfileChat } from '../hooks/use-profile-chat';

export function NewProfileChatContainer() {
  const promptInputRef = useRef<PromptInputHandle>(null);
  const [inputValue, setInputValue] = useState('');
  const navigate = useNavigate();
  const location = useLocation();

  const { messages, sendMessage, addToolResult, status, ready, onStart, setMessages } =
    useProfileChat({});

  const startResearchMutation = useMutation(api.businessProfiles.mutations.startBusinessProfiling);

  const addJob = useJobStore(state => state.addJob);
  const updateJob = useJobStore(state => state.updateJob);

  const [trackedJobId, setTrackedJobId] = useState<Id<'_scheduled_functions'> | null>(null);
  const [globalJobId, setGlobalJobId] = useState<string | null>(null);

  const jobStatus = useQuery(
    api.utils.scheduled_functions.getScheduledFunctionStatus,
    trackedJobId ? { scheduledFunctionId: trackedJobId } : 'skip'
  );

  const initialized = useRef(false);

  useEffect(() => {
    if (!initialized.current && ready && messages.length === 0) {
      initialized.current = true;
      onStart();
    }
  }, [ready, messages.length, onStart]);

  // Update job status in store when Convex job status changes
  useEffect(() => {
    if (!globalJobId || !jobStatus || !trackedJobId) return;

    if (jobStatus === 'success') {
      updateJob({
        _id: globalJobId,
        _type: 'NewBusinessProfileJob',
        convexJobId: trackedJobId,
        status: 'completed',
        profileId: null, // TODO: Profile ID not available until job completes. Need to add return value to runBusinessProfiling action or poll for new profile after completion
      });
    } else if (jobStatus === 'failed' || jobStatus === 'canceled') {
      updateJob({
        _id: globalJobId,
        _type: 'NewBusinessProfileJob',
        convexJobId: trackedJobId,
        status: 'failed',
        profileId: null,
      });
    }
  }, [jobStatus, globalJobId, trackedJobId, updateJob]);

  // Append success message when research completes and user is still on this screen
  const successMessageAppendedRef = useRef(false);
  useEffect(() => {
    if (successMessageAppendedRef.current) return;
    if (jobStatus !== 'success') return;
    if (location.pathname !== '/profiles/new') return;

    // Append fake assistant message using setMessages
    setMessages(prev => [
      ...prev,
      {
        id: `success-${Date.now()}`,
        role: 'assistant',
        parts: [
          {
            type: 'text',
            text: 'Your profile is ready! You can view it now or continue exploring. [Go to profiles →](/profiles)',
          },
        ],
      },
    ]);

    successMessageAppendedRef.current = true;
  }, [jobStatus, location.pathname, setMessages]);

  // Convex action: server URL existence check
  const checkUrlExists = useAction(api.businessProfiles.actions.checkUrlExists);

  const onUrlCheck = useMemo(
    () =>
      createUrlCheckHandler({
        addToolResult,
        checkUrlExists,
        onAfter: () => setInputValue(''),
      }),
    [addToolResult, checkUrlExists]
  );

  const resetInput = useCallback(() => setInputValue(''), []);

  const currentMultipleChoiceTool = useMemo(
    () => getCurrentMultipleChoiceTool(messages),
    [messages]
  );

  const handleSubmit = useCallback(async () => {
    if (inputValue.trim() === '') return;

    if (
      !shouldAllowSubmit({ messages, input: inputValue }, [ruleBlockSubmitWhenUrlValidatorOpen]).ok
    )
      return;

    // We are currently on a multiple choice message
    if (currentMultipleChoiceTool != null) {
      if (!currentMultipleChoiceTool.input?.allowCustomInput) {
        // If the active tool does not allow custom input, return
        return;
      }

      // If the active tool allows custom input, return as its output
      // We do not send a message to the LLM, as the tool call automatically sends for us
      addToolResult({
        tool: 'createMultipleChoiceMessageTool',
        toolCallId: currentMultipleChoiceTool.toolCallId,
        output: { chosenOption: null, customInput: inputValue.trim() },
      });
      resetInput();
      return;
    }

    await sendMessage({ text: inputValue });
    resetInput();
  }, [messages, inputValue, sendMessage, addToolResult, resetInput, currentMultipleChoiceTool]);

  const inputDisabled = useMemo(
    () =>
      !ready ||
      shouldBlockInput(
        {
          messages,
        },
        [ruleBlockInputWhenUrlValidatorOpen]
      ),
    [messages, ready]
  );

  useEffect(() => {
    if (!inputDisabled && promptInputRef.current) {
      promptInputRef.current.focus();
    }
  }, [inputDisabled]);

  const onStartResearch = useCallback(
    async (
      toolCall: InferUITool<typeof startResearchTool>['input']
    ): Promise<Id<'_scheduled_functions'> | null> => {
      const { summary, normalizedUrl, category, businessName } = toolCall;
      const scheduledId = await startResearchMutation({
        name: businessName,
        websiteUrl: normalizedUrl ?? undefined,
        category,
        summary,
        overwriteExisting: null,
      });

      if (scheduledId) {
        setTrackedJobId(scheduledId);

        // Create a global job ID and add to store
        const jobId = crypto.randomUUID();
        setGlobalJobId(jobId);

        addJob({
          _id: jobId,
          _type: 'NewBusinessProfileJob',
          convexJobId: scheduledId,
          status: 'inProgress',
          profileId: null,
        });
      }

      return scheduledId;
    },
    [startResearchMutation, addJob]
  );

  const getJobStatus = useCallback(
    (jobId: string) => {
      // Only return status if this is the job we're tracking
      if (jobId === trackedJobId) {
        return jobStatus;
      }
      return;
    },
    [trackedJobId, jobStatus]
  );

  const onGoToNewProfile = useCallback(() => {
    navigate('/profiles');
  }, [navigate]);

  return (
    <div className="flex h-full flex-col pb-8">
      <Conversation className="min-h-0 w-full flex-1">
        <ConversationContent className="mx-auto flex w-full max-w-4xl flex-col gap-4 px-4 sm:px-6 lg:px-8">
          {messages.map(message => (
            <div key={message.id}>
              {renderMessage(message, {
                assistantLogoSrc: '/aery_logo.webp',
                onUrlCheck,
                onNoUrl: (toolCallId: string) => {
                  addToolResult({
                    tool: 'urlValidatorTool',
                    toolCallId,
                    output: {
                      hasUrl: false,
                      normalizedUrl: null,
                      reason: 'no_url',
                    },
                  });
                  resetInput();
                },
                onStartResearch,
                onGoToNewProfile,
                getJobStatus,
                addToolResult,
              })}
            </div>
          ))}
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

      <div className="mx-auto w-full max-w-4xl px-4 sm:px-6 lg:px-8">
        <NewQuizInput
          ref={promptInputRef}
          value={inputValue}
          disabled={inputDisabled}
          onValueChange={setInputValue}
          onSubmit={handleSubmit}
        />
      </div>
    </div>
  );
}
