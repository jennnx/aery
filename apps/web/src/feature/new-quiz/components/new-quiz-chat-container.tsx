import {
  Conversation,
  ConversationContent,
  ConversationScrollButton,
} from '@aery/ui/components/ai-elements/conversation';
import { AssistantMessage } from '@aery/quiz-ui/components/message';
import { useCallback, useMemo, useRef, useState } from 'react';
import type { PromptInputHandle } from '@aery/ui/components/prompt-input';
import { Loader } from '@aery/ui/components/loader';

import { NewQuizInput } from './new-quiz-input';
import { useNewQuizIdeaChat } from '../hooks/use-create-new-quiz-idea-chat';
import { renderMessage } from '../utils/message-renderers/render-message';
import { createNewQuizInitialMessages } from '../utils/create-new-quiz-flow-initial-message';

export function NewQuizChatContainer() {
  const promptInputRef = useRef<PromptInputHandle>(null);
  const [inputValue, setInputValue] = useState('');

  const initialMessages = useMemo(() => {
    return createNewQuizInitialMessages();
  }, []);

  const { messages, sendMessage, addToolResult, status, ready } =
    useNewQuizIdeaChat({
      path: '/ideate/chat',
      initialMessages,
      sendAutomaticallyWhenToolCallCompleted: true,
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
  const inputDisabled = !ready;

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

  return (
    <div className="flex h-full flex-col pb-8">
      <Conversation className="min-h-0 w-full flex-1">
        <ConversationContent className="mx-auto flex w-full max-w-4xl flex-col gap-4 px-4 sm:px-6 lg:px-8">
          <>
            {messages.map(message => (
              <div key={message.id}>
                {renderMessage(message, {
                  messageContentClassName: 'mt-1',
                  assistantLogoSrc: '/aery_logo.webp',
                  disabled: status !== 'ready',
                  onMultipleChoiceSelect: onChoiceSelect,
                })}
              </div>
            ))}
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
