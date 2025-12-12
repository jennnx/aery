import { useChat } from '@ai-sdk/react';
import type { UIMessage } from 'ai';
import { DefaultChatTransport } from 'ai';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type StreamStatus = 'idle' | 'streaming' | 'compiling' | 'complete' | 'error';

type ResultStreamMessage = UIMessage<unknown, never, never>;

/**
 * Body shape for preview mode (authenticated, uses quizId)
 */
type PreviewBody = {
  quizId: string;
  answers: Array<unknown>;
};

/**
 * Body shape for runtime mode (public, uses releaseId + optional sessionId)
 */
type RuntimeBody = {
  releaseId: string;
  answers: Array<unknown>;
  sessionId?: string;
};

export type UseResultStreamOptions = {
  /** Base URL for the streaming endpoint (e.g. import.meta.env.VITE_CONVEX_REQUEST_URL) */
  baseUrl: string;
  /** Mode determines endpoint path and auth requirements */
  mode: 'preview' | 'runtime';
  /** Quiz ID - required for preview mode */
  quizId?: string;
  /** Release ID - required for runtime mode */
  releaseId?: string;
  /** Session ID - optional for runtime mode */
  sessionId?: string | null;
  /** User's answers */
  answers: Array<unknown>;
  /**
   * Token getter for authenticated requests (preview mode).
   * If provided, requests will include Authorization header.
   * If omitted, requests are public (runtime mode).
   */
  getAccessToken?: () => Promise<string | null>;
  /**
   * MDX compilation function - injected by consumer.
   * Typically wraps a Convex action.
   */
  compileMdx: (content: string) => Promise<{ code: string }>;
  /** Called when streaming and compilation complete successfully */
  onComplete?: (result: { code: string; reasoningText: string; mdxText: string }) => void;
  /** Called when an error occurs during streaming or compilation */
  onError?: (error: Error) => void;
};

export type UseResultStreamReturn = {
  /** Current status of the streaming process */
  status: StreamStatus;
  /** Accumulated reasoning text from the LLM */
  reasoningText: string;
  /** Accumulated MDX text from the LLM */
  mdxText: string;
  /** Compiled MDX code (available when status is 'complete') */
  resultCode: string | null;
  /** Error message if status is 'error' */
  error: string | null;
  /** Start the streaming process */
  startGeneration: () => void;
  /** Reset the stream state (for retry/reset) */
  reset: () => void;
  /** Whether the hook is ready to start generation */
  ready: boolean;
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function getEndpointPath(mode: 'preview' | 'runtime'): string {
  return mode === 'preview' ? '/runtime/result/preview' : '/runtime/result/hosted';
}

function parseMessageParts(message: ResultStreamMessage): {
  reasoningText: string;
  mdxText: string;
} {
  let reasoningText = '';
  let mdxText = '';

  for (const part of message.parts) {
    if (part.type === 'text') {
      mdxText += part.text;
    } else if (part.type === 'reasoning') {
      reasoningText += part.text;
    }
  }

  return { reasoningText, mdxText };
}

// ---------------------------------------------------------------------------
// Hook
// ---------------------------------------------------------------------------

/**
 * Hook for streaming quiz result generation.
 *
 * This hook handles:
 * 1. Creating the appropriate transport (authenticated or public)
 * 2. Streaming the LLM response with reasoning enabled
 * 3. Separating reasoning parts from text (MDX) parts
 * 4. Compiling the MDX after streaming completes
 *
 * @example
 * ```tsx
 * // Preview mode (authenticated)
 * const { getAccessToken } = useAuth();
 * const compileMdxAction = useAction(api.leads.actions.compileMdxForResult);
 *
 * const stream = useResultStream({
 *   baseUrl: import.meta.env.VITE_CONVEX_REQUEST_URL,
 *   mode: 'preview',
 *   quizId,
 *   answers,
 *   getAccessToken,
 *   compileMdx: (content) => compileMdxAction({ markdownContent: content }),
 *   onComplete: handleComplete,
 * });
 *
 * // Runtime mode (public)
 * const stream = useResultStream({
 *   baseUrl: import.meta.env.VITE_CONVEX_REQUEST_URL,
 *   mode: 'runtime',
 *   releaseId,
 *   sessionId,
 *   answers,
 *   compileMdx: (content) => compileMdxAction({ markdownContent: content }),
 *   onComplete: handleComplete,
 * });
 * ```
 */
export function useResultStream({
  baseUrl,
  mode,
  quizId,
  releaseId,
  sessionId,
  answers,
  getAccessToken,
  compileMdx,
  onComplete,
  onError,
}: UseResultStreamOptions): UseResultStreamReturn {
  // ---------------------------------------------------------------------------
  // State
  // ---------------------------------------------------------------------------

  const [status, setStatus] = useState<StreamStatus>('idle');
  const [reasoningText, setReasoningText] = useState('');
  const [mdxText, setMdxText] = useState('');
  const [resultCode, setResultCode] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Track if we've started to prevent double-starts
  const hasStartedRef = useRef(false);

  // Track if component is mounted for async cleanup
  const isMountedRef = useRef(true);
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  // ---------------------------------------------------------------------------
  // Body ref for request data (avoids stale closures)
  // ---------------------------------------------------------------------------

  const bodyRef = useRef<PreviewBody | RuntimeBody | null>(null);

  useEffect(() => {
    if (mode === 'preview' && quizId) {
      bodyRef.current = { quizId, answers } satisfies PreviewBody;
    } else if (mode === 'runtime' && releaseId) {
      bodyRef.current = {
        releaseId,
        answers,
        ...(sessionId ? { sessionId } : {}),
      } satisfies RuntimeBody;
    }
  }, [mode, quizId, releaseId, sessionId, answers]);

  // ---------------------------------------------------------------------------
  // Stable callback refs (avoid stale closures in useChat callbacks)
  // ---------------------------------------------------------------------------

  const compileMdxRef = useRef(compileMdx);
  const onCompleteRef = useRef(onComplete);
  const onErrorRef = useRef(onError);

  useEffect(() => {
    compileMdxRef.current = compileMdx;
  }, [compileMdx]);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    onErrorRef.current = onError;
  }, [onError]);

  // ---------------------------------------------------------------------------
  // Transport creation
  // ---------------------------------------------------------------------------

  const transport = useMemo(() => {
    const cleanBase = baseUrl.replace(/\/+$/, '');
    const path = getEndpointPath(mode);
    const apiUrl = `${cleanBase}${path}`;

    return new DefaultChatTransport({
      api: apiUrl,
      credentials: 'include',
      prepareSendMessagesRequest: args => {
        const finalBody = {
          messages: args.messages,
          id: args.id,
          messageId: args.messageId,
          ...args.body,
          ...(bodyRef.current ? { ...bodyRef.current } : {}),
        };
        return { body: finalBody };
      },
      headers: async (): Promise<Record<string, string>> => {
        // If getAccessToken is provided, use authenticated headers
        if (getAccessToken) {
          const token = await getAccessToken();
          if (!token) throw new Error('Not authenticated');
          return {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          };
        }
        // Public (runtime) mode - no auth header
        return {
          'Content-Type': 'application/json',
        };
      },
    });
    // baseUrl and mode are typically constants, getAccessToken identity may change
    // but we use it via closure so transport doesn't need to recreate on every change
  }, [baseUrl, mode, getAccessToken]);

  // ---------------------------------------------------------------------------
  // Chat hook
  // ---------------------------------------------------------------------------

  const chat = useChat<ResultStreamMessage>({
    transport,
    messages: [],
    onFinish: async ({ message }: { message: ResultStreamMessage }) => {
      const { reasoningText: finalReasoning, mdxText: finalMdx } = parseMessageParts(message);

      // Update state with final values
      if (isMountedRef.current) {
        setMdxText(finalMdx);
        setReasoningText(finalReasoning);
      }

      // Compile MDX
      if (finalMdx.trim()) {
        if (isMountedRef.current) {
          setStatus('compiling');
        }

        try {
          const { code } = await compileMdxRef.current(finalMdx);

          if (isMountedRef.current) {
            setResultCode(code);
            setStatus('complete');
          }

          onCompleteRef.current?.({ code, reasoningText: finalReasoning, mdxText: finalMdx });
        } catch (err) {
          console.error('MDX compilation failed:', err);

          if (isMountedRef.current) {
            setError(err instanceof Error ? err.message : 'Failed to compile result');
            setStatus('error');
          }

          onErrorRef.current?.(err instanceof Error ? err : new Error('Failed to compile result'));
        }
      } else {
        if (isMountedRef.current) {
          setError('No content generated');
          setStatus('error');
        }

        onErrorRef.current?.(new Error('No content generated'));
      }
    },
    onError: (err: Error) => {
      console.error('Stream error:', err);

      if (isMountedRef.current) {
        setError(err.message);
        setStatus('error');
      }

      onErrorRef.current?.(err);
    },
  });

  // ---------------------------------------------------------------------------
  // Track streaming progress by watching messages
  // ---------------------------------------------------------------------------

  useEffect(() => {
    if (status !== 'streaming') return;

    const lastMessage = chat.messages[chat.messages.length - 1];
    if (!lastMessage || lastMessage.role !== 'assistant') return;

    const { reasoningText: currentReasoning, mdxText: currentMdx } = parseMessageParts(lastMessage);

    setReasoningText(currentReasoning);
    setMdxText(currentMdx);
  }, [chat.messages, status]);

  // ---------------------------------------------------------------------------
  // Actions
  // ---------------------------------------------------------------------------

  const startGeneration = useCallback(() => {
    if (hasStartedRef.current || status !== 'idle') return;

    hasStartedRef.current = true;
    setStatus('streaming');
    setReasoningText('');
    setMdxText('');
    setResultCode(null);
    setError(null);

    // Send an empty message to trigger the stream
    // The server will use the IDs and answers from the body
    chat.sendMessage({ text: '' });
  }, [chat, status]);

  const reset = useCallback(() => {
    hasStartedRef.current = false;
    setStatus('idle');
    setReasoningText('');
    setMdxText('');
    setResultCode(null);
    setError(null);
    chat.setMessages([]);
  }, [chat]);

  // ---------------------------------------------------------------------------
  // Ready state
  // ---------------------------------------------------------------------------

  const hasRequiredIds = mode === 'preview' ? Boolean(quizId) : Boolean(releaseId);
  const ready = hasRequiredIds && chat.status === 'ready' && status === 'idle';

  // ---------------------------------------------------------------------------
  // Return
  // ---------------------------------------------------------------------------

  return {
    status,
    reasoningText,
    mdxText,
    resultCode,
    error,
    startGeneration,
    reset,
    ready,
  };
}
