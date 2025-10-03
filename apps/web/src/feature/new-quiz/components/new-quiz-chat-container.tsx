import {
  Conversation,
  ConversationContent,
  ConversationScrollButton,
} from '@aery/ui/components/ai-elements/conversation';
import { AssistantMessage } from '@aery/quiz-ui/components/message';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { PromptInputHandle } from '@aery/ui/components/prompt-input';
import { Loader } from '@aery/ui/components/loader';

import { NewQuizInput } from './new-quiz-input';
import { useNewQuizIdeaChat } from '../hooks/use-create-new-quiz-idea-chat';
import { renderNewQuizMessage as renderNewQuizMessageUtil } from '../utils/render-new-quiz-message';
import { createNewQuizInitialMessages } from '../utils/create-new-quiz-flow-initial-message';
import type { AssistantStartIdeationRenderOptions } from '@aery/ai/ui';
import {
  shouldBlockInput,
  shouldAllowSubmit,
  getCurrentMultipleChoiceTool,
  ruleBlockInputWhenMultiChoiceDisallowsCustomInput,
  ruleBlockInputWhenConfirmCreateVisible,
  type ChooseIdeaItem,
} from '@aery/ai';
import { useAction, useMutation } from 'convex/react';
import { api } from '@aery/backend/_generated/api';
import { useAuthState } from '@/hooks/use-auth-state';
import type { NewQuizIdeaMessage } from '../hooks/use-create-new-quiz-idea-chat';
import { useNavigate } from 'react-router';
import { toast } from '@aery/ui/components/sonner';

export function NewQuizChatContainer() {
  const promptInputRef = useRef<PromptInputHandle>(null);
  const [inputValue, setInputValue] = useState('');
  const [loadingDelayDone, setLoadingDelayDone] = useState(false);
  const [ideating, setIdeating] = useState(false);
  const [userRequests, setUserRequests] = useState<string>('');

  const { activeBusinessProfileId } = useAuthState();
  const navigate = useNavigate();
  const beginCreation = useMutation(api.quizzes.mutations.beginQuizCreation);

  const ideateQuizAction = useAction(api.quizIdeas.actions.ideateQuiz);

  const { messages, sendMessage, addToolResult, status, ready } =
    useNewQuizIdeaChat({
      initialMessages: createNewQuizInitialMessages(),
    });

  const resetInput = useCallback(() => setInputValue(''), []);
  useEffect(() => {
    const timeout = setTimeout(() => {
      setLoadingDelayDone(true);
    }, 750);

    return () => {
      clearTimeout(timeout);
    };
  }, []);

  const currentMultipleChoiceTool = useMemo(() => {
    return getCurrentMultipleChoiceTool(messages);
  }, [messages]);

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
  }, [
    messages,
    inputValue,
    sendMessage,
    addToolResult,
    resetInput,
    currentMultipleChoiceTool,
  ]);

  /** Disable input via shared policies */
  const inputDisabled = useMemo(
    () =>
      !ready ||
      ideating ||
      shouldBlockInput(
        {
          messages,
        },
        [
          ruleBlockInputWhenMultiChoiceDisallowsCustomInput,
          ruleBlockInputWhenConfirmCreateVisible,
        ]
      ),
    [messages, ready, ideating]
  );

  useEffect(() => {
    if (!inputDisabled && promptInputRef.current) {
      promptInputRef.current.focus();
    }
  }, [inputDisabled]);

  const onChoiceSelect = useCallback(
    ({
      toolCallId,
      optionLabel,
    }: {
      toolCallId: string;
      optionLabel: string;
    }) => {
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
      if (!activeBusinessProfileId) return;
      try {
        toast.info('Your quiz is underway! This will only take a minute.');
        const res = await beginCreation({
          businessProfileId: activeBusinessProfileId,
          input: {
            kind: 'yesIdea',
            details: {
              title,
              purpose,
              fullDescription: fullDetails,
              userRequests: fullDetails,
            },
          },
        });
        navigate(`/quiz/${res.quizId}/edit`);
      } catch {
        toast.error('Failed to start quiz creation');
      }
    },
    [activeBusinessProfileId, beginCreation, navigate]
  );

  const onStartIdeation = useCallback(
    async (
      toolCall: Parameters<
        NonNullable<AssistantStartIdeationRenderOptions['onStartIdeation']>
      >[0],
      toolCallId: Parameters<
        NonNullable<AssistantStartIdeationRenderOptions['onStartIdeation']>
      >[1]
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
        if (!activeBusinessProfileId) return;
        (async () => {
          try {
            toast.info('Your quiz is underway! This will only take a minute.');
            const res = await beginCreation({
              businessProfileId: activeBusinessProfileId,
              input: {
                kind: 'noIdea',
                idea: {
                  ideaName: idea.ideaName,
                  ideaOneLiner: idea.ideaOneLiner,
                  ideaFullDescription: idea.ideaFullDescription,
                  ideaSupportingStat: idea.ideaSupportingStat,
                  ideaSlot: idea.ideaSlot,
                  userRequests,
                },
              },
            });
            navigate(`/quiz/${res.quizId}/edit`);
          } catch {
            toast.error('Failed to start quiz creation');
          }
        })();
      },
    }),
    [
      onChoiceSelect,
      onStartIdeation,
      ideating,
      activeBusinessProfileId,
      beginCreation,
      navigate,
      userRequests,
    ]
  );

  const renderNewQuizMessage = useCallback(
    (message: NewQuizIdeaMessage) =>
      renderNewQuizMessageUtil(message, renderOptions, {
        onConfirm: handleConfirmCreateQuiz,
      }),
    [handleConfirmCreateQuiz, renderOptions]
  );

  return (
    <div className="flex h-full flex-col pb-8">
      <Conversation className="min-h-0 w-full flex-1">
        <ConversationContent className="mx-auto flex w-full max-w-4xl flex-col gap-4 px-4 pb-16 sm:px-6 lg:px-8">
          <>
            {loadingDelayDone &&
              messages.map(message => (
                <div key={message.id}>{renderNewQuizMessage(message)}</div>
              ))}
            {(!loadingDelayDone || status === 'submitted') && (
              <AssistantMessage
                messageContentClassName="mt-1"
                message={<Loader variant="loading-dots" text="Thinking" />}
                assistantLogoSrc="/aery_logo.webp"
              />
            )}
          </>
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
