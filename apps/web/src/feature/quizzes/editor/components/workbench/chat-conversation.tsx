import { renderMessage } from '@aery/ai/ui';
import type { EditorUIMessage, Id } from '@aery/backend/types';
import { AssistantMessage } from '@aery/quiz-ui/components/message';
import { ConversationEmptyState } from '@aery/ui/components/ai-elements/conversation';
import { Loader } from '@aery/ui/components/loader';
import { Fragment } from 'react';
import { ChatLoadingSkeleton } from './chat-loading-skeleton';

type ChatConversationProps = {
  messages: EditorUIMessage[];
  isLoading?: boolean;
  isInitialLoading?: boolean;
  onConfirmChanges?: (args: {
    toolCallId: string;
    key: Id<'quizDraftSuggestions'>;
  }) => Promise<void>;
  onRejectChanges?: (args: { toolCallId: string }) => void;
};

export function ChatConversation({
  messages,
  isLoading,
  isInitialLoading,
  onConfirmChanges,
  onRejectChanges,
}: ChatConversationProps) {
  // Show skeleton loading when initially loading messages
  if (isInitialLoading) {
    return <ChatLoadingSkeleton />;
  }

  // Show empty state only when not loading and no messages
  if (messages.length === 0) {
    return (
      <ConversationEmptyState
        title="Nothing here yet!"
        description="Send a message to start a conversation"
      />
    );
  }

  return (
    <>
      {messages.map(message => {
        const rendered = renderMessage(message, {
          userMessageContentClassName: '!bg-primary !text-primary-foreground',
          onConfirmChanges,
          onRejectChanges,
        });
        return rendered ? <Fragment key={message.id}>{rendered}</Fragment> : null;
      })}
      {isLoading && (
        <AssistantMessage
          messageContentClassName="mt-1"
          message={<Loader variant="loading-dots" text="Thinking" />}
          assistantLogoSrc="/aery_logo.webp"
        />
      )}
    </>
  );
}
