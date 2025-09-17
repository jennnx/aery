import {
  ChatContainerContent,
  ChatContainerRoot,
} from '@aery/ui/components/chat-container-with-anchor';
import {
  AssistantMessage,
  UserMessage,
} from '@aery/quiz-ui/components/message';
import { useEffect, useRef } from 'react';

import type { PromptInputHandle } from '@aery/ui/components/prompt-input';

import { NewQuizInput } from './new-quiz-input';

const sampleConversation = [
  { role: 'assistant', message: 'Hey John!' },
  { role: 'user', message: 'Hello, how are you?' },
  { role: 'assistant', message: "I'm doing well, thank you!" },
  { role: 'user', message: 'What is your name?' },
  { role: 'assistant', message: 'My name is John.' },
  { role: 'user', message: 'What is your favorite color?' },
  { role: 'assistant', message: 'My favorite color is blue.' },
];

export function NewQuizChatContainer() {
  const promptInputRef = useRef<PromptInputHandle>(null);

  useEffect(() => {
    promptInputRef.current?.focus();
  }, []);

  return (
    <div className="flex h-full flex-col pb-8">
      <ChatContainerRoot className="min-h-0 flex-1">
        <ChatContainerContent className="flex flex-col gap-8">
          {sampleConversation.map(message =>
            message.role === 'assistant' ? (
              <AssistantMessage
                key={message.message}
                message={message.message}
              />
            ) : (
              <UserMessage
                key={message.message}
                message={message.message}
                userName="John"
              />
            )
          )}
        </ChatContainerContent>
      </ChatContainerRoot>
      <NewQuizInput ref={promptInputRef} />
    </div>
  );
}
