import { useCallback, useRef } from 'react';

/**
 * Hook to handle iframe embed communication via postMessage.
 * Detects if the app is running inside an iframe and provides utilities
 * to send messages to the parent frame.
 */

const PARENT_ORIGIN = '*'; // Allow any parent origin for embeds

interface UseIframeEmbedReturn {
  isEmbedded: boolean;
  sendReady: () => void;
  sendHeight: (height: number) => void;
  sendSubmitted: (data: { submissionId?: string }) => void;
  sendError: (error: { message: string; code?: string }) => void;
}

export function useIframeEmbed(): UseIframeEmbedReturn {
  // Detect immediately during render (synchronous check)
  const isEmbedded = useRef(window.self !== window.top);

  const postToParent = useCallback((message: object) => {
    if (!isEmbedded.current) return;
    try {
      window.parent.postMessage(message, PARENT_ORIGIN);
    } catch (error) {
      console.error('[AeryRuntime] Failed to post message to parent:', error);
    }
  }, []);

  const sendReady = useCallback(() => {
    postToParent({ type: 'AERY_IFRAME_READY' });
  }, [postToParent]);

  const sendHeight = useCallback(
    (height: number) => {
      postToParent({ type: 'AERY_SET_HEIGHT', height });
    },
    [postToParent]
  );

  const sendSubmitted = useCallback(
    (data: { submissionId?: string }) => {
      postToParent({ type: 'AERY_SUBMITTED', ...data });
    },
    [postToParent]
  );

  const sendError = useCallback(
    (error: { message: string; code?: string }) => {
      postToParent({ type: 'AERY_ERROR', ...error });
    },
    [postToParent]
  );

  return {
    isEmbedded: isEmbedded.current,
    sendReady,
    sendHeight,
    sendSubmitted,
    sendError,
  };
}
