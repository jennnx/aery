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
import { Fragment, useCallback, useEffect, useRef, useState } from 'react';
import type { AeryUIMessage } from '@aery/types/ai';
import { createChoiceMessage } from '@aery/types/ai';
import type { PromptInputHandle } from '@aery/ui/components/prompt-input';
import { Loader } from '@aery/ui/components/loader';

import { NewQuizInput } from './new-quiz-input';
import { useAeryChat } from '@/hooks/use-aery-chat';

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

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setIsIntroDelayDone(true);
      promptInputRef.current?.focus();
    }, INTRO_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    promptInputRef.current?.focus();
  }, []);

  const getMessageText = (m: AeryUIMessage) =>
    (m.parts ?? [])
      .filter(
        (part): part is { type: 'text'; text: string } =>
          part.type === 'text' &&
          typeof (part as { text?: unknown }).text === 'string'
      )
      .map(part => part.text)
      .join('');

  const handleSubmit = useCallback(async () => {
    await sendMessage({ text: inputValue });
    setInputValue('');
    promptInputRef.current?.focus();
  }, [inputValue, sendMessage]);

  return (
    <div className="flex h-full flex-col pb-8">
      <Conversation className="min-h-0 w-full flex-1">
        <ConversationContent className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-4 sm:px-6 lg:px-8">
          {!isIntroDelayDone ? (
            <AssistantMessage
              message={<Loader variant="text-shimmer" text="Thinking" />}
            />
          ) : (
            <>
              {messages.map(message => {
                const text = getMessageText(message);
                const choiceState = getChoiceState(message.id);
                const choices = choiceState?.options ?? [];
                const isLastMessage =
                  messages[messages.length - 1]?.id === message.id;

                if (message.role === 'assistant') {
                  return (
                    <div key={message.id}>
                      <AssistantMessage
                        messageContentClassName="mt-1"
                        message={text}
                      />
                      {choices && choices.length > 0 && (
                        <MultipleChoiceOptions
                          messageId={message.id}
                          options={choices}
                          disabled={status !== 'ready' || !isLastMessage}
                          selectedOptionId={choiceState?.selectedOptionId}
                          className="ml-11 max-w-[90%]"
                          onOptionClick={optionId =>
                            void answerChoice({
                              messageId: message.id,
                              optionId,
                            })
                          }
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
                  message={<Loader variant="text-shimmer" text="Thinking" />}
                />
              )}
            </>
          )}
        </ConversationContent>
        <ConversationScrollButton />
      </Conversation>

      <div className="mx-auto w-full max-w-3xl px-4 sm:px-6 lg:px-8">
        <NewQuizInput
          ref={promptInputRef}
          value={inputValue}
          disabled={!isIntroDelayDone || !ready}
          onValueChange={setInputValue}
          onSubmit={handleSubmit}
        />
      </div>
    </div>
  );
}
