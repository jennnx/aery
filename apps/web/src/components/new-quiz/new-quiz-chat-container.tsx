import {
  Conversation,
  ConversationContent,
  ConversationScrollButton,
} from '@aery/ui/components/ai-elements/conversation';
import {
  AssistantMessage,
  UserMessage,
} from '@aery/quiz-ui/components/message';
import { MultipleChoiceOptions } from '@aery/quiz-ui/components/multiple-choice-options';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { AeryUIMessage } from '@aery/types/ai';
import { createChoiceMessage } from '@aery/types/ai';
import type { PromptInputHandle } from '@aery/ui/components/prompt-input';
import { Loader } from '@aery/ui/components/loader';

import { NewQuizInput } from './new-quiz-input';
import { useKeyboardChoiceSelection } from './use-keyboard-choice-selection';
import { useLatestChoiceContext } from './use-latest-choice-context';
import { useAeryChat } from '@/hooks/use-aery-chat';
import { getMessageText } from '@/lib/chat-message-utils';

const INTRO_MESSAGE =
  "Hey, let's get your new quiz rolling. First question — do you already have a specific quiz idea in mind?";
const INTRO_DELAY_MS = 1000;

const INITIAL_MESSAGES: AeryUIMessage[] = [
  createChoiceMessage({
    id: 'intro-message',
    text: INTRO_MESSAGE,
    options: [
      {
        id: 'intro-option-yes',
        label: 'Yes — I already know exactly what I want to make',
        letter: 'A',
      },
      {
        id: 'intro-option-no',
        label: 'Not yet — help me brainstorm the right quiz',
        letter: 'B',
      },
    ],
  }),
];

export function NewQuizChatContainer() {
  const promptInputRef = useRef<PromptInputHandle>(null);
  const [inputValue, setInputValue] = useState('');
  const [isIntroDelayDone, setIsIntroDelayDone] = useState(false);

  const { messages, sendMessage, status, ready, getChoiceState, answerChoice } =
    useAeryChat({
      path: '/ideate/chat',
      initialMessages: INITIAL_MESSAGES,
    });

  const latestChoiceContext = useLatestChoiceContext({
    messages,
    getChoiceState,
  });

  const {
    letterSelection,
    handleLetterSelectionSubmit,
    handleInputKeyDown,
    resetInput,
  } = useKeyboardChoiceSelection({
    latestChoiceContext,
    inputValue,
    setInputValue,
    answerChoice,
  });

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setIsIntroDelayDone(true);
    }, INTRO_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, []);

  // Focus the input when it becomes enabled on mount
  useEffect(() => {
    if (isIntroDelayDone && ready) {
      promptInputRef.current?.focus();
    }
  }, [isIntroDelayDone, ready]);

  const handleSubmit = useCallback(async () => {
    if (await handleLetterSelectionSubmit()) {
      return;
    }

    if (!inputValue.trim()) {
      return;
    }

    await sendMessage({ text: inputValue });
    resetInput();

    // Re-focus after submission if input is ready
    if (isIntroDelayDone && ready) {
      promptInputRef.current?.focus();
    }
  }, [
    handleLetterSelectionSubmit,
    inputValue,
    resetInput,
    sendMessage,
    isIntroDelayDone,
    ready,
  ]);

  return (
    <div className="flex h-full flex-col pb-8">
      <Conversation className="min-h-0 w-full flex-1">
        <ConversationContent className="mx-auto flex w-full max-w-4xl flex-col gap-8 px-4 sm:px-6 lg:px-8">
          {!isIntroDelayDone ? (
            <AssistantMessage
              messageContentClassName="mt-1"
              message={<Loader variant="text-shimmer" text="Thinking" />}
              assistantLogoSrc="/aery_logo.webp"
            />
          ) : (
            <>
              {messages.map(message => {
                const text = getMessageText(message);
                const choiceState = getChoiceState(message.id);
                const choices = choiceState?.options ?? [];
                const isLastMessage =
                  messages[messages.length - 1]?.id === message.id;
                const keyboardSelectedOptionId =
                  letterSelection?.messageId === message.id
                    ? letterSelection.optionId
                    : undefined;
                const selectedOptionId =
                  keyboardSelectedOptionId ?? choiceState?.selectedOptionId;

                if (message.role === 'assistant') {
                  return (
                    <div key={message.id}>
                      <AssistantMessage
                        messageContentClassName="mt-1"
                        message={text}
                        assistantLogoSrc="/aery_logo.webp"
                      />
                      {choices && choices.length > 0 && (
                        <MultipleChoiceOptions
                          messageId={message.id}
                          options={choices}
                          disabled={status !== 'ready' || !isLastMessage}
                          selectedOptionId={selectedOptionId}
                          className="ml-11 max-w-[90%]"
                          onOptionClick={optionId => {
                            resetInput();
                            void answerChoice({
                              messageId: message.id,
                              optionId,
                            });
                          }}
                        />
                      )}
                    </div>
                  );
                }

                return (
                  <UserMessage key={message.id} message={text} userName="You" />
                );
              })}
              {status === 'submitted' && (
                <AssistantMessage
                  messageContentClassName="mt-1"
                  message={<Loader variant="text-shimmer" text="Thinking" />}
                  assistantLogoSrc="/aery_logo.webp"
                />
              )}
            </>
          )}
        </ConversationContent>
        <ConversationScrollButton />
      </Conversation>

      <div className="mx-auto w-full max-w-4xl px-4 sm:px-6 lg:px-8">
        <NewQuizInput
          ref={promptInputRef}
          value={inputValue}
          disabled={!isIntroDelayDone || !ready}
          onValueChange={setInputValue}
          onSubmit={handleSubmit}
          onKeyDown={handleInputKeyDown}
        />
      </div>
    </div>
  );
}
