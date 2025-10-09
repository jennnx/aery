import { api } from '@aery/backend/_generated/api';
import { useMutation, useQuery } from 'convex/react';
import { useCallback } from 'react';
import { useAuthState } from '@/hooks/use-auth-state';
import { useEditorChat } from '../../hooks/use-editor-chat';
import { useQuizId } from '../../hooks/use-quiz-id';
import { useWorkbenchStore } from '../../hooks/use-workbench-store';
import { buildContext } from '../../lib/build-context';
import { ChatConversation } from './chat-conversation';
import { ChatInput } from './chat-input';

export function WorkbenchChat() {
  const quizId = useQuizId();
  const authState = useAuthState();
  const businessProfileId = authState?.activeBusinessProfileId;
  const { currentChatId, setChatId } = useWorkbenchStore();
  const createChat = useMutation(api.quizzes.editor.mutations.createChat);

  // Note: Only hydrate initialMessages on first load
  const storedMessages = useQuery(
    api.quizzes.editor.queries.getMessagesForChat,
    currentChatId
      ? {
          chatId: currentChatId,
        }
      : 'skip'
  );

  // Only show loading skeleton when we have a currentChatId but storedMessages is undefined
  // This means we're loading messages for an existing chat
  const initialMessagesLoading = Boolean(currentChatId && storedMessages === undefined);
  const initialMessages = initialMessagesLoading || !currentChatId ? [] : storedMessages;
  const chatKey = currentChatId && !initialMessagesLoading ? currentChatId : null;

  const { messages, sendMessage, status, ready } = useEditorChat({
    id: chatKey,
    initialMessages: initialMessages ?? [],
  });

  const handleSend = useCallback(
    async (messageText: string) => {
      if (!(quizId && businessProfileId)) return;

      // Build context payload to tell backend what scope/selection state we're in
      const context = buildContext();

      // If no active chat, create one first, then send the message
      if (!currentChatId) {
        const { chatId } = await createChat({
          prompt: messageText,
          quizId,
          businessProfileId,
        });
        setChatId(chatId);
        // Immediately send the first message with the new chatId and context
        await sendMessage({ text: messageText }, { body: { chatId, context } });
        return;
      }

      // Otherwise, send the message to the existing chat, including chatId and context
      await sendMessage({ text: messageText }, { body: { chatId: currentChatId, context } });
    },
    [quizId, businessProfileId, currentChatId, createChat, setChatId, sendMessage]
  );

  const isPending = !ready;

  return (
    <div className="relative flex size-full flex-1 flex-col overflow-hidden">
      <div className="flex-1 overflow-y-auto p-4">
        <ChatConversation
          messages={messages}
          isLoading={status === 'submitted'}
          isInitialLoading={initialMessagesLoading}
        />
      </div>
      <div className="p-4">
        <ChatInput onSend={handleSend} disabled={isPending} />
      </div>
    </div>
  );
}
