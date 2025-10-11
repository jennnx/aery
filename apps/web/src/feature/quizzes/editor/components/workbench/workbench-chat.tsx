import { api } from '@aery/backend/_generated/api';
import type { Id } from '@aery/backend/_generated/dataModel';
import { useMutation, useQuery } from 'convex/react';
import { useCallback, useEffect, useRef } from 'react';
import { useAuthState } from '@/hooks/use-auth-state';
import { useEditorChat } from '../../hooks/use-editor-chat';
import { useQuizId } from '../../hooks/use-quiz-id';
import { useWorkbenchStore } from '../../hooks/use-workbench-store';
import { ChatConversation } from './chat-conversation';
import { ChatInput } from './chat-input';

export function WorkbenchChat() {
  const quizId = useQuizId();
  const authState = useAuthState();
  const businessProfileId = authState?.activeBusinessProfileId;
  const { currentChatId, setChatId } = useWorkbenchStore();
  const createChat = useMutation(api.quizzes.editor.mutations.createChat);
  const pendingInitialMessageRef = useRef<string | null>(null);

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
  // Only issue a stable chat key when the initial convex query returns with fresh messages
  const chatKey = currentChatId && !initialMessagesLoading ? currentChatId : null;

  const { messages, sendMessage, status, ready } = useEditorChat({
    id: chatKey,
    initialMessages: initialMessages ?? [],
  });

  // In order to get a streaming response: We create a new chat, kick off a summary, navigate to the new chat on the client, then send the message immediately. Wait for server to populate the initial system message.
  useEffect(() => {
    console.log(chatKey, pendingInitialMessageRef.current, initialMessages);
    if (
      chatKey != null &&
      pendingInitialMessageRef.current &&
      storedMessages?.length &&
      storedMessages.length > 0
    ) {
      console.log('sending');
      sendMessage(
        { text: pendingInitialMessageRef.current },
        {
          body: { chatId: currentChatId },
        }
      );
      pendingInitialMessageRef.current = '';
    }
  }, [chatKey, sendMessage, initialMessages, currentChatId, storedMessages?.length]);

  const handleCreateNewChat = useCallback(
    async (messageText: string, businessProfileId: Id<'businessProfiles'>) => {
      const { chatId } = await createChat({
        prompt: messageText,
        quizId,
        businessProfileId,
      });
      pendingInitialMessageRef.current = messageText;
      setChatId(chatId);
    },
    [createChat, quizId, setChatId]
  );

  const handleSend = useCallback(
    async (messageText: string) => {
      // Null check
      if (!(quizId && businessProfileId)) return;

      // If no active chat, create one first, then send the message
      if (!currentChatId) {
        await handleCreateNewChat(messageText, businessProfileId);
        return;
      }

      // Otherwise, send the message to the existing chat, including chatId
      await sendMessage({ text: messageText }, { body: { chatId: currentChatId } });
    },
    [quizId, businessProfileId, currentChatId, sendMessage, handleCreateNewChat]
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
