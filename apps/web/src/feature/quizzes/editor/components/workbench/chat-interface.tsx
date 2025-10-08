import {
  Conversation,
  ConversationEmptyState,
} from '@aery/ui/components/ai-elements/conversation';

export function ChatInterface() {
  return (
    <div className="relative flex size-full flex-1 flex-col divide-y overflow-hidden p-4">
      <Conversation>
        <ConversationEmptyState />
      </Conversation>
    </div>
  );
}
