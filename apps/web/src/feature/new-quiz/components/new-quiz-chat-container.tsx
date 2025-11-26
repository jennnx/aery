import {
  type ChooseIdeaItem,
  getCurrentMultipleChoiceTool,
  ruleBlockInputWhenConfirmCreateVisible,
  ruleBlockInputWhenMultiChoiceDisallowsCustomInput,
  shouldAllowSubmit,
  shouldBlockInput,
} from '@aery/ai';
import type { AssistantStartIdeationRenderOptions } from '@aery/ai/ui';
import { api } from '@aery/backend/_generated/api';
import { AssistantMessage } from '@aery/quiz-ui/components/message';
import {
  Conversation,
  ConversationContent,
  ConversationScrollButton,
} from '@aery/ui/components/ai-elements/conversation';
import { Loader } from '@aery/ui/components/loader';
import type { PromptInputHandle } from '@aery/ui/components/prompt-input';
import { toast } from '@aery/ui/components/sonner';
import { useAction, useMutation } from 'convex/react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { useAppAuth } from '@/hooks/use-app-auth';
import type { NewQuizIdeaMessage } from '../hooks/use-create-new-quiz-idea-chat';
import { useNewQuizIdeaChat } from '../hooks/use-create-new-quiz-idea-chat';
import { getInitialUserMessage } from '../utils/create-new-quiz-flow-initial-message';
import { renderNewQuizMessage as renderNewQuizMessageUtil } from '../utils/render-new-quiz-message';
import { NewQuizInput } from './new-quiz-input';
import type { QuizFlow } from './quiz-flow-selection';

type NewQuizChatContainerProps = {
  flow: QuizFlow;
};

export function NewQuizChatContainer({ flow }: NewQuizChatContainerProps) {
  const promptInputRef = useRef<PromptInputHandle>(null);
  const [inputValue, setInputValue] = useState('');
  const [ideating, setIdeating] = useState(false);
  const [userRequests, setUserRequests] = useState<string>('');
  const hasSentInitialMessage = useRef(false);

  const { activeBusinessProfileId } = useAppAuth();
  const navigate = useNavigate();
  const beginCreation = useMutation(api.quizzes.mutations.beginQuizCreation);
  type BeginCreationArgs = Parameters<typeof beginCreation>[0];
  type BeginCreationInput = BeginCreationArgs['input'];

  const ideateQuizAction = useAction(api.quizIdeas.actions.ideateQuiz);

  // Start with empty messages - we'll send the initial user message on mount
  const emptyMessages = useMemo(() => [] as NewQuizIdeaMessage[], []);

  const { messages, sendMessage, addToolResult, status, ready } = useNewQuizIdeaChat({
    initialMessages: emptyMessages,
    flow,
  });

  // Send the initial user message once when the chat is ready
  const initialUserMessage = useMemo(() => getInitialUserMessage(flow), [flow]);
  useEffect(() => {
    if (ready && !hasSentInitialMessage.current) {
      hasSentInitialMessage.current = true;
      void sendMessage({ text: initialUserMessage });
    }
  }, [ready, sendMessage, initialUserMessage]);

  const resetInput = useCallback(() => setInputValue(''), []);

  const currentMultipleChoiceTool = useMemo(
    () => getCurrentMultipleChoiceTool(messages),
    [messages]
  );

  const startQuizCreation = useCallback(
    async (input: BeginCreationInput) => {
      if (!activeBusinessProfileId) return false;

      toast.info('Your quiz is underway! This will only take a minute.');
      try {
        const res = await beginCreation({
          businessProfileId: activeBusinessProfileId,
          input,
        });
        navigate(`/quiz/${res.quizId}/edit`);
        return true;
      } catch {
        toast.error('Failed to start quiz creation');
        return false;
      }
    },
    [activeBusinessProfileId, beginCreation, navigate]
  );

  const handleSubmit = useCallback(async () => {
    if (!shouldAllowSubmit({ messages, input: inputValue }, []).ok) return;

    if (currentMultipleChoiceTool != null) {
      if (!currentMultipleChoiceTool.input?.allowCustomInput) {
        return;
      }

      // If the active tool allows custom input, add the tool result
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

  /** Disable input via shared policies */
  const inputDisabled = useMemo(
    () =>
      !ready ||
      ideating ||
      shouldBlockInput(
        {
          messages,
        },
        [ruleBlockInputWhenMultiChoiceDisallowsCustomInput, ruleBlockInputWhenConfirmCreateVisible]
      ),
    [messages, ready, ideating]
  );

  useEffect(() => {
    if (!inputDisabled && promptInputRef.current) {
      promptInputRef.current.focus();
    }
  }, [inputDisabled]);

  const onChoiceSelect = useCallback(
    ({ toolCallId, optionLabel }: { toolCallId: string; optionLabel: string }) => {
      addToolResult({
        tool: 'createMultipleChoiceMessageTool',
        toolCallId,
        output: { chosenOption: optionLabel, customInput: null },
      });

      resetInput();
    },
    [addToolResult, resetInput]
  );

  const handleConfirmCreateQuiz = useCallback(
    async ({
      title,
      purpose,
      fullDetails,
    }: {
      title: string;
      purpose: string;
      fullDetails: string;
    }) => {
      await startQuizCreation({
        kind: 'yesIdea',
        details: {
          title,
          purpose,
          fullDescription: fullDetails,
          userRequests: fullDetails,
        },
      });
    },
    [startQuizCreation]
  );

  const onStartIdeation = useCallback(
    async (
      toolCall: Parameters<NonNullable<AssistantStartIdeationRenderOptions['onStartIdeation']>>[0],
      toolCallId: Parameters<NonNullable<AssistantStartIdeationRenderOptions['onStartIdeation']>>[1]
    ) => {
      setIdeating(true);
      if (!activeBusinessProfileId) {
        setIdeating(false);
        return;
      }

      // Store user requests for later use when an idea is chosen
      setUserRequests(toolCall.details);

      const result = await ideateQuizAction({
        userRequests: toolCall.details,
        businessProfileId: activeBusinessProfileId,
      });

      setIdeating(false);
      if (result.error != null) {
        addToolResult({
          tool: 'confirmIdeateQuizFlow',
          toolCallId,
          output: {
            error: result.error,
          },
        });
        return;
      }

      addToolResult({
        tool: 'confirmIdeateQuizFlow',
        toolCallId,
        output: result.object,
      });
    },
    [addToolResult, activeBusinessProfileId, ideateQuizAction]
  );

  const renderOptions = useMemo(
    () => ({
      messageContentClassName: 'mt-1',
      assistantLogoSrc: '/aery_logo.webp',
      onMultipleChoiceSelect: onChoiceSelect,
      onStartIdeation,
      researchStarted: ideating,
      onChooseIdea: ({ idea }: { idea: ChooseIdeaItem }) => {
        void startQuizCreation({
          kind: 'noIdea',
          idea: {
            ideaName: idea.ideaName,
            ideaOneLiner: idea.ideaOneLiner,
            ideaFullDescription: idea.ideaFullDescription,
            ideaSupportingStat: idea.ideaSupportingStat,
            ideaSlot: idea.ideaSlot,
            userRequests,
          },
        });
      },
    }),
    [onChoiceSelect, onStartIdeation, ideating, startQuizCreation, userRequests]
  );

  const renderNewQuizMessage = useCallback(
    (message: NewQuizIdeaMessage) =>
      renderNewQuizMessageUtil(message, renderOptions, {
        onConfirm: handleConfirmCreateQuiz,
      }),
    [handleConfirmCreateQuiz, renderOptions]
  );

  // Show loading indicator when:
  // 1. Status is 'submitted' (waiting for response from server)
  // 2. Status is 'streaming' but no messages have arrived yet
  // 3. Ideating (running ideation action in background)
  const isWaitingForFirstContent = status === 'streaming' && messages.length === 0;
  const showLoading = status === 'submitted' || isWaitingForFirstContent || ideating;

  // Determine the loading text based on state
  const loadingText = ideating ? 'Brainstorming' : 'Thinking';

  return (
    <div className="flex h-full flex-col pb-8">
      <Conversation className="min-h-0 w-full flex-1">
        <ConversationContent className="mx-auto flex w-full max-w-4xl flex-col gap-4 px-4 pb-16 sm:px-6 lg:px-8">
          {messages.map(message => (
            <div key={message.id}>{renderNewQuizMessage(message)}</div>
          ))}
          {showLoading && (
            <AssistantMessage
              messageContentClassName="mt-1"
              message={<Loader variant="loading-dots" text={loadingText} />}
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
