import {
  Conversation,
  ConversationContent,
  ConversationScrollButton,
} from '@aery/ui/components/ai-elements/conversation';
import { AssistantMessage } from '@aery/quiz-ui/components/message';
import { useCallback, useRef, useState } from 'react';
import type { AeryUIMessage } from '@aery/types/ai';
import { createChoiceMessage } from '@aery/types/ai';
import type { PromptInputHandle } from '@aery/ui/components/prompt-input';
import { Loader } from '@aery/ui/components/loader';

import { NewQuizInput } from './new-quiz-input';
import { useLatestChoiceContext } from './use-latest-choice-context';
import { useAeryChat } from '@/hooks/use-aery-chat';
import { renderMessage } from '@/lib/message-renderers/render-message';

const INTRO_MESSAGES = [
  "Hey, let's get your new quiz rolling. First question — do you already have a specific quiz idea in mind?",
  'Hey there! Ready to create your new quiz? First off — do you have a particular quiz concept already figured out?',
  "Hi! Let's start building your quiz. Quick question first — is there a specific quiz idea you already have in mind?",
  'Hello! Time to get your quiz creation started. To begin with — do you already have a defined quiz concept ready to go?',
  "Hey! Let's kick off your new quiz. Starting question — have you already got a specific quiz idea in mind?",
  'Hi there! Ready to build your quiz? First things first — do you have a particular quiz concept already planned out?',
  "Hello! Let's get your quiz rolling. Initial question — is there a specific quiz idea you already have in mind?",
  'Hey! Time to create your new quiz. First up — do you already have a defined quiz concept ready to work with?',
  "Hi! Let's start your quiz creation process. To start — have you already got a specific quiz idea in mind?",
  'Hello there! Ready to build your quiz? First question — is there a particular quiz concept you already have figured out?',
];

const getRandomIntroMessage = (): string => {
  return INTRO_MESSAGES[Math.floor(Math.random() * INTRO_MESSAGES.length)]!;
};

const INITIAL_MESSAGES: AeryUIMessage[] = [
  createChoiceMessage({
    id: 'intro-message',
    text: getRandomIntroMessage(),
    options: [
      {
        id: 'intro-option-yes',
        label: 'Yes — I already have an idea of what I want to make',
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

  const {
    messages,
    sendMessage,
    addToolResult,
    status,
    ready,
    getChoiceState,
    answerChoice,
  } = useAeryChat({
    path: '/ideate/chat',
    initialMessages: INITIAL_MESSAGES,
    sendAutomaticallyWhenToolCallCompleted: true,
  });

  const latestChoiceContext = useLatestChoiceContext({
    messages,
    getChoiceState,
  });

  const resetInput = useCallback(() => setInputValue(''), []);

  const handleSubmit = useCallback(async () => {
    if (!inputValue.trim()) {
      return;
    }

    await sendMessage({ text: inputValue });
    resetInput();

    // Re-focus after submission if input is ready
    if (ready) {
      promptInputRef.current?.focus();
    }
  }, [inputValue, resetInput, sendMessage, ready]);

  /** Disable input if latest assistant message exposes choices and custom input isn't allowed */
  const inputDisabled =
    !ready ||
    (latestChoiceContext && latestChoiceContext.allowCustomInput !== true);

  return (
    <div className="flex h-full flex-col pb-8">
      <Conversation className="min-h-0 w-full flex-1">
        <ConversationContent className="mx-auto flex w-full max-w-4xl flex-col gap-4 px-4 sm:px-6 lg:px-8">
          <>
            {messages.map(message => {
              const choiceState = getChoiceState(message.id);
              const isLastMessage =
                messages[messages.length - 1]?.id === message.id;
              if (message.role === 'assistant') {
                const options = choiceState?.options ?? [];
                const selectedOptionId = choiceState?.selectedOptionId;
                return (
                  <div key={message.id}>
                    {renderMessage(message, {
                      messageContentClassName: 'mt-1',
                      assistantLogoSrc: '/aery_logo.webp',
                      messageId: message.id,
                      options,
                      disabled: status !== 'ready' || !isLastMessage,
                      selectedOptionId,
                      allowCustomInput: choiceState?.allowCustomInput,
                      onConfirm: toolCallId =>
                        addToolResult({
                          tool: 'createQuizFromDetails',
                          toolCallId,
                          output: 'confirmed',
                        }),
                      onEdit: toolCallId =>
                        addToolResult({
                          tool: 'createQuizFromDetails',
                          toolCallId,
                          output: 'edit',
                        }),
                      onOptionClick: optionId => {
                        resetInput();
                        void answerChoice({
                          messageId: message.id,
                          optionId,
                        });
                      },
                    })}
                  </div>
                );
              }

              return <div key={message.id}>{renderMessage(message)}</div>;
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
        />
      </div>
    </div>
  );
}
