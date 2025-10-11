import { renderMessage } from '@aery/ai/ui';
import type { EditorUIMessage } from '@aery/backend/types';
import { AssistantMessage } from '@aery/quiz-ui/components/message';
import { Conversation, ConversationEmptyState } from '@aery/ui/components/ai-elements/conversation';
import { Loader } from '@aery/ui/components/loader';
import { ChatLoadingSkeleton } from './chat-loading-skeleton';

type ChatConversationProps = {
  messages: EditorUIMessage[];
  isLoading?: boolean;
  isInitialLoading?: boolean;
};

export function ChatConversation({ messages, isLoading, isInitialLoading }: ChatConversationProps) {
  // Show skeleton loading when initially loading messages
  if (isInitialLoading) {
    return <ChatLoadingSkeleton />;
  }

  // Show empty state only when not loading and no messages
  if (messages.length === 0) {
    return (
      <Conversation>
        <ConversationEmptyState
          title="Nothing here yet!"
          description="Send a message to start a conversation"
        />
      </Conversation>
    );
  }

  return (
    <Conversation>
      {messages.map(message =>
        renderMessage(message, {
          userMessageContentClassName: '!bg-primary !text-primary-foreground',
        })
      )}
      {isLoading && (
        <AssistantMessage
          messageContentClassName="mt-1"
          message={<Loader variant="loading-dots" text="Thinking" />}
          assistantLogoSrc="/aery_logo.webp"
        />
      )}
    </Conversation>
  );
}
