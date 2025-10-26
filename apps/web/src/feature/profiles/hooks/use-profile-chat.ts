import { createAuthedChatTransport } from '@aery/ai';
import { api } from '@aery/backend/_generated/api';
import type { ProfileFlowToolSet } from '@aery/backend/types';
import { toast } from '@aery/ui/components/sonner';
import { type UseChatHelpers, type UseChatOptions, useChat } from '@ai-sdk/react';
import { useAuth } from '@workos-inc/authkit-react';
import type { UIMessage } from 'ai';
import { lastAssistantMessageIsCompleteWithToolCalls } from 'ai';
import { useAction } from 'convex/react';
import { useCallback, useEffect, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router';

type ProfileMessageMeta = {
  hidden?: boolean;
};

export type ProfileChatMessage = UIMessage<ProfileMessageMeta, never, ProfileFlowToolSet>;

type ProfileChatOptions = Omit<UseChatOptions<ProfileChatMessage>, 'transport'> & {
  initialMessages?: ProfileChatMessage[];
};

export function useProfileChat({
  initialMessages,
  ...opts
}: ProfileChatOptions): UseChatHelpers<ProfileChatMessage> & {
  ready: boolean;
  onStart: () => void;
} {
  const { getAccessToken, isLoading: authLoading } = useAuth();

  const saveManualProfilingAction = useAction(api.businessProfiles.actions.saveManualProfiling);

  const messagesRef = useRef<ProfileChatMessage[]>(initialMessages ?? []);

  const navigate = useNavigate();

  const base = import.meta.env?.VITE_CONVEX_REQUEST_URL as string | undefined;
  if (!base) throw new Error('VITE_CONVEX_REQUEST_URL is missing. Set it.');

  const transport = useMemo(
    () =>
      createAuthedChatTransport({
        baseUrl: base,
        path: '/profile/chat',
        getAccessToken,
      }),
    [getAccessToken]
  );

  const chat = useChat<ProfileChatMessage>({
    ...opts,
    transport,
    messages: initialMessages ?? [],
    sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithToolCalls,
    async onToolCall({ toolCall }) {
      if (toolCall.dynamic) return;
      switch (toolCall.toolName) {
        case 'completeManualProfiling':
          try {
            const result = await saveManualProfilingAction({
              conversationHistory: messagesRef.current,
            });
            toast.success('Business profile saved');
            navigate(`/profiles/${result.profileId}`);
          } catch (e) {
            chat.addToolResult({
              tool: 'completeManualProfiling',
              toolCallId: toolCall.toolCallId,
              output: {
                success: false,
                error: e instanceof Error ? e.message : 'Failed to save business profile',
              },
            });
            toast.error('Failed to save profile');
          }
          break;
        default:
          return;
      }
    },
  });

  useEffect(() => {
    messagesRef.current = chat.messages;
  }, [chat.messages]);

  const ready = !authLoading && chat.status === 'ready';

  const onStart = useCallback(() => {
    chat.sendMessage({
      text: "Let's get started.",
      metadata: { hidden: true },
    });
  }, [chat]);

  return { ...chat, ready, onStart };
}
