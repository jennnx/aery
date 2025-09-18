import {
  ChatContainerContent,
  ChatContainerRoot,
} from '@aery/ui/components/chat-container-with-anchor';
import {
  AssistantMessage,
  UserMessage,
} from '@aery/quiz-ui/components/message';
import { faker } from '@faker-js/faker';
import { useCallback, useEffect, useRef, useState } from 'react';

import type { PromptInputHandle } from '@aery/ui/components/prompt-input';

import { NewQuizInput } from './new-quiz-input';

type ChatMessage = {
  id: string;
  role: 'assistant' | 'user';
  content: string;
};

const createMessageId = () =>
  typeof globalThis.crypto?.randomUUID === 'function'
    ? globalThis.crypto.randomUUID()
    : faker.string.uuid();

const INITIAL_ASSISTANT_MESSAGE: ChatMessage = {
  id: createMessageId(),
  role: 'assistant',
  content:
    "Hey there! I'm your Aery companion. Tell me a bit about your brand so we can sketch the perfect quiz together.",
};

export function NewQuizChatContainer() {
  const promptInputRef = useRef<PromptInputHandle>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([INITIAL_ASSISTANT_MESSAGE]);
  const [inputValue, setInputValue] = useState('');

  useEffect(() => {
    promptInputRef.current?.focus();
  }, []);

  const appendAssistantMessage = useCallback(() => {
    const assistantMessage: ChatMessage = {
      id: createMessageId(),
      role: 'assistant',
      content: faker.lorem.sentence(),
    };

    setMessages(prev => [...prev, assistantMessage]);
  }, []);

  const handleSendMessage = useCallback(() => {
    const trimmedValue = inputValue.trim();
    if (!trimmedValue) {
      return;
    }

    const userMessage: ChatMessage = {
      id: createMessageId(),
      role: 'user',
      content: trimmedValue,
    };

    setMessages(prev => [...prev, userMessage]);
    setInputValue('');
    promptInputRef.current?.focus();

    appendAssistantMessage();
  }, [appendAssistantMessage, inputValue]);

  return (
    <div className="flex h-full flex-col pb-8">
      <ChatContainerRoot className="min-h-0 flex-1">
        <ChatContainerContent className="flex flex-col gap-8">
          {messages.map(message =>
            message.role === 'assistant' ? (
              <AssistantMessage key={message.id} message={message.content} />
            ) : (
              <UserMessage
                key={message.id}
                message={message.content}
                userName="You"
              />
            )
          )}
        </ChatContainerContent>
      </ChatContainerRoot>
      <NewQuizInput
        ref={promptInputRef}
        value={inputValue}
        onValueChange={setInputValue}
        onSubmit={handleSendMessage}
      />
    </div>
  );
}
