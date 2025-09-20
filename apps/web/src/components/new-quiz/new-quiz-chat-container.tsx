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
import {
  type KeyboardEventHandler,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { AeryUIMessage } from '@aery/types/ai';
import { createChoiceMessage } from '@aery/types/ai';
import type { PromptInputHandle } from '@aery/ui/components/prompt-input';
import { Loader } from '@aery/ui/components/loader';

import { NewQuizInput } from './new-quiz-input';
import { useAeryChat } from '@/hooks/use-aery-chat';
import { stripAssistantContext } from '@/hooks/chat-context';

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
  const [letterSelection, setLetterSelection] = useState<{
    messageId: string;
    optionId: string;
  } | null>(null);

  const { messages, sendMessage, status, ready, getChoiceState, answerChoice } =
    useAeryChat({
      path: '/ideate/chat',
      initialMessages: INITIAL_MESSAGES,
    });

  const latestChoiceContext = useMemo(() => {
    for (let index = messages.length - 1; index >= 0; index -= 1) {
      const message = messages[index];
      if (!message || message.role !== 'assistant') {
        continue;
      }

      const state = getChoiceState(message.id);
      if (!state || state.options.length === 0) {
        continue;
      }

      const isLatestMessage = messages[messages.length - 1]?.id === message.id;
      if (!isLatestMessage) {
        return undefined;
      }

      return {
        messageId: message.id,
        options: state.options,
        selectedOptionId: state.selectedOptionId,
      };
    }

    return undefined;
  }, [getChoiceState, messages]);

  useEffect(() => {
    if (!latestChoiceContext) {
      setLetterSelection(null);
      return;
    }

    const trimmed = inputValue.trim();
    if (trimmed.length !== 1) {
      setLetterSelection(null);
      return;
    }

    const matchingOption = latestChoiceContext.options.find(
      option => option.letter.toLowerCase() === trimmed.toLowerCase()
    );

    if (!matchingOption) {
      setLetterSelection(null);
      return;
    }

    setLetterSelection(prev => {
      if (
        prev?.messageId === latestChoiceContext.messageId &&
        prev.optionId === matchingOption.id
      ) {
        return prev;
      }
      return {
        messageId: latestChoiceContext.messageId,
        optionId: matchingOption.id,
      };
    });
  }, [inputValue, latestChoiceContext]);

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
    stripAssistantContext(
      (m.parts ?? [])
        .filter(
          (part): part is { type: 'text'; text: string } =>
            part.type === 'text' &&
            typeof (part as { text?: unknown }).text === 'string'
        )
        .map(part => part.text)
        .join('')
    );

  const handleLetterSelectionSubmit = useCallback(async () => {
    if (!letterSelection) return false;
    const { messageId, optionId } = letterSelection;
    await answerChoice({ messageId, optionId });
    setInputValue('');
    setLetterSelection(null);
    promptInputRef.current?.focus();
    return true;
  }, [answerChoice, letterSelection]);

  const handleSubmit = useCallback(async () => {
    if (await handleLetterSelectionSubmit()) {
      return;
    }

    if (!inputValue.trim()) {
      return;
    }

    await sendMessage({ text: inputValue });
    setInputValue('');
    promptInputRef.current?.focus();
  }, [handleLetterSelectionSubmit, inputValue, sendMessage]);

  const handleInputKeyDown = useCallback<
    KeyboardEventHandler<HTMLTextAreaElement>
  >(
    event => {
      if (event.key !== 'Enter' || event.shiftKey) {
        return;
      }
      if (event.nativeEvent.isComposing) {
        return;
      }
      if (!letterSelection) {
        return;
      }
      event.preventDefault();
      void handleLetterSelectionSubmit();
    },
    [handleLetterSelectionSubmit, letterSelection]
  );

  return (
    <div className="flex h-full flex-col pb-8">
      <Conversation className="min-h-0 w-full flex-1">
        <ConversationContent className="mx-auto flex w-full max-w-4xl flex-col gap-8 px-4 sm:px-6 lg:px-8">
          {!isIntroDelayDone ? (
            <AssistantMessage
              messageContentClassName="mt-1"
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
                      />
                      {choices && choices.length > 0 && (
                        <MultipleChoiceOptions
                          messageId={message.id}
                          options={choices}
                          disabled={status !== 'ready' || !isLastMessage}
                          selectedOptionId={selectedOptionId}
                          className="ml-11 max-w-[90%]"
                          onOptionClick={optionId => {
                            setLetterSelection(null);
                            setInputValue('');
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
