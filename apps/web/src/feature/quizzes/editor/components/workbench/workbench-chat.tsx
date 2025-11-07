import { api } from '@aery/backend/_generated/api';
import type { Id } from '@aery/backend/_generated/dataModel';
import {
  Conversation,
  ConversationContent,
  ConversationScrollButton,
} from '@aery/ui/components/ai-elements/conversation';
import { useMutation, useQuery } from 'convex/react';
import { useCallback, useEffect, useRef } from 'react';
import { useAppAuth } from '@/hooks/use-app-auth';
import { useEditorChat } from '../../hooks/use-editor-chat';
import { useQuizId } from '../../hooks/use-quiz-id';
import { useWorkbenchStore } from '../../hooks/use-workbench-store';
import { ChatConversation } from './chat-conversation';
import { ChatInput } from './chat-input';

export function WorkbenchChat() {
  const quizId = useQuizId();
  const authState = useAppAuth();
  const businessProfileId = authState.activeBusinessProfileId;
  const { currentChatId, setChatId } = useWorkbenchStore();
  const createChat = useMutation(api.quizzes.editor.mutations.createChat);
  const pendingInitialMessageRef = useRef<string | null>(null);
  const commitDraftSuggestion = useMutation(api.quizzes.editor.drafts.commitDraftSuggestion);

  // Usage gating: Editor Chat requires 3 credits; prevent sending when blocked
  const usageStatus = useQuery(api.billing.usage.domains.queries.getEditorChatUsageStatus);
  const blocked = usageStatus?.canGenerate === false;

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

  const bodyRef = useRef<object | null>(null);
  useEffect(() => {
    if (currentChatId) {
      bodyRef.current = { chatId: currentChatId };
    } else {
      bodyRef.current = null;
    }
  }, [currentChatId]);

  const { messages, sendMessage, addToolResult, status, ready } = useEditorChat({
    id: chatKey,
    initialMessages: initialMessages ?? [],
    bodyRef,
  });

  const inputRef = useRef<HTMLTextAreaElement>(null);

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

  const handleConfirmChanges = useCallback(
    async ({ toolCallId, key }: { toolCallId: string; key: Id<'quizDraftSuggestions'> }) => {
      const res = await commitDraftSuggestion({ suggestionId: key });
      if (!res.ok) {
        addToolResult({
          tool: 'requestConfirmChangesFromUser',
          toolCallId,
          output: { approved: true, applied: false, error: res.error },
        });
        return;
      }

      addToolResult({
        tool: 'requestConfirmChangesFromUser',
        toolCallId,
        output: { approved: true, applied: true },
      });
      return;
    },
    [addToolResult, commitDraftSuggestion]
  );

  const handleRejectChanges = useCallback(
    ({ toolCallId }: { toolCallId: string }) => {
      addToolResult({
        tool: 'requestConfirmChangesFromUser',
        toolCallId,
        output: { approved: false, applied: false },
      });
    },
    [addToolResult]
  );

  const isPending = !ready;
  const inputDisabled = isPending;

  // Autofocus input when ready and not disabled
  useEffect(() => {
    if (!inputDisabled && inputRef.current) {
      inputRef.current.focus();
    }
  }, [inputDisabled]);

  return (
    <div className="flex min-h-0 flex-1 flex-col pb-8">
      <Conversation className="min-h-0 w-full flex-1">
        <ConversationContent className="flex w-full flex-col gap-4 p-4 pb-16">
          <ChatConversation
            messages={messages}
            isLoading={status === 'submitted'}
            isInitialLoading={initialMessagesLoading}
            onConfirmChanges={handleConfirmChanges}
            onRejectChanges={handleRejectChanges}
          />
        </ConversationContent>
        <ConversationScrollButton />
      </Conversation>

      <div className="flex-shrink-0 p-4">
        <ChatInput
          ref={inputRef}
          onSend={handleSend}
          disabled={isPending}
          blocked={blocked}
          blockedMessage={usageStatus?.message}
        />
      </div>
    </div>
  );
}
