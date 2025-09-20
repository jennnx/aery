import {
  ChatContainerContent,
  ChatContainerRoot,
} from '@aery/ui/components/chat-container-with-anchor';
import {
  AssistantMessage,
  UserMessage,
} from '@aery/quiz-ui/components/message';
import { useCallback, useEffect, useRef, useState } from 'react';

import type { PromptInputHandle } from '@aery/ui/components/prompt-input';
import { Loader } from '@aery/ui/components/loader';

import { NewQuizInput } from './new-quiz-input';
import { useAeryChat } from '@/hooks/use-aery-chat';

export function NewQuizChatContainer() {
  const promptInputRef = useRef<PromptInputHandle>(null);
  const [inputValue, setInputValue] = useState('');

  const { messages, sendMessage, ready, status } = useAeryChat({
    path: '/ideate/chat',
  });

  useEffect(() => {
    promptInputRef.current?.focus();
  }, []);

  // Helper to extract all text parts from a message
  function getMessageText(message: {
    parts: Array<{ type: string; text?: string }>;
  }) {
    if (!message.parts) return '';
    return message.parts
      .filter(part => part.type === 'text' && typeof part.text === 'string')
      .map(part => part.text)
      .join('');
  }

  const handleSubmit = useCallback(async () => {
    await sendMessage({
      text: inputValue,
    });
    setInputValue('');
    promptInputRef.current?.focus();
  }, [inputValue, sendMessage, promptInputRef]);

  return (
    <div className="flex h-full flex-col pb-8">
      <ChatContainerRoot className="min-h-0 w-full flex-1">
        <ChatContainerContent className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-4 sm:px-6 lg:px-8">
          {messages.map(message => {
            const text = getMessageText(message);
            if (message.role === 'assistant') {
              return <AssistantMessage key={message.id} message={text} />;
            } else {
              return (
                <UserMessage key={message.id} message={text} userName="You" />
              );
            }
          })}
          {status === 'submitted' && (
            <AssistantMessage
              message={<Loader variant="text-shimmer" text="Thinking" />}
            />
          )}
        </ChatContainerContent>
      </ChatContainerRoot>
      <div className="mx-auto w-full max-w-3xl px-4 sm:px-6 lg:px-8">
        <NewQuizInput
          ref={promptInputRef}
          value={inputValue}
          disabled={!ready}
          onValueChange={setInputValue}
          onSubmit={handleSubmit}
        />
      </div>
    </div>
  );
}
