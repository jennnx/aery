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
import { useCallback, useRef, useState } from 'react';
import type { AeryUIMessage } from '@aery/types/ai';
import { createChoiceMessage } from '@aery/types/ai';
import type { PromptInputHandle } from '@aery/ui/components/prompt-input';
import { Loader } from '@aery/ui/components/loader';

import { NewQuizInput } from './new-quiz-input';
import { useKeyboardChoiceSelection } from './use-keyboard-choice-selection';
import { useLatestChoiceContext } from './use-latest-choice-context';
import { useAeryChat } from '@/hooks/use-aery-chat';
import { renderMessageContent } from '@/lib/chat-message-utils';

const INTRO_MESSAGE =
  "Hey, let's get your new quiz rolling. First question — do you already have a specific quiz idea in mind?";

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
    if (ready) {
      promptInputRef.current?.focus();
    }
  }, [handleLetterSelectionSubmit, inputValue, resetInput, sendMessage, ready]);

  /** Disable input if latest assistant message exposes choices and custom input isn't allowed */
  const inputDisabled =
    !ready ||
    (latestChoiceContext && latestChoiceContext.allowCustomInput !== true);

  return (
    <div className="flex h-full flex-col pb-8">
      <Conversation className="min-h-0 w-full flex-1">
        <ConversationContent className="mx-auto flex w-full max-w-4xl flex-col gap-8 px-4 sm:px-6 lg:px-8">
          <>
            {messages.map(message => {
              const content = renderMessageContent(message);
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
                      message={content}
                      assistantLogoSrc="/aery_logo.webp"
                    />
                    {message?.ui?.type === 'choices' && (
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
                    {message?.ui?.type === 'choices' &&
                      message?.ui?.allowCustomInput !== true && (
                        <div className="text-muted-foreground mt-2 ml-14 max-w-[90%] text-xs">
                          Please choose from one of the options above.
                        </div>
                      )}
                  </div>
                );
              }

              return (
                <UserMessage
                  key={message.id}
                  message={content}
                  userName="You"
                />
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
          onKeyDown={handleInputKeyDown}
        />
      </div>
    </div>
  );
}
