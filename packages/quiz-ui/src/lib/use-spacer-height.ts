import { type RefObject, useLayoutEffect, useRef, useState } from 'react';
import { useIsMobile } from './use-is-mobile';

/**
 * Calculates dynamic spacer height to push the latest message to the top of the scroll container.
 * Only active on mobile devices (< 640px).
 *
 * On mobile: Latest message appears at top with padding, history scrollable above
 * On desktop: Normal stick-to-bottom behavior (spacer = 0)
 *
 * @param containerRef - Ref to the scroll container element
 * @param messagesRef - Ref to the messages wrapper element
 * @param dependencies - Array of dependencies to trigger recalculation (e.g., [messages.length])
 * @returns Spacer height in pixels (0 on desktop or when messages don't fit)
 */
export function useSpacerHeight(
  containerRef: RefObject<HTMLElement | null> | undefined,
  messagesRef: RefObject<HTMLElement | null> | undefined,
  dependencies: unknown[]
): number {
  const [height, setHeight] = useState(0);
  const rafRef = useRef<number | undefined>(undefined);
  const isMobile = useIsMobile();

  useLayoutEffect(() => {
    // Early exit on desktop - no spacer needed
    if (!isMobile) {
      setHeight(0);
      return;
    }

    if (!containerRef?.current || !messagesRef?.current) {
      return;
    }

    const measure = () => {
      if (rafRef.current !== undefined) {
        cancelAnimationFrame(rafRef.current);
      }
      rafRef.current = requestAnimationFrame(() => {
        // We intentionally read these values inside RAF callback, not as dependencies
        // Adding them to deps would cause infinite re-render loops
        const containerHeight = containerRef.current?.clientHeight ?? 0;

        // Find the last assistant message (current question being answered)
        const allMessages = Array.from(messagesRef.current?.children ?? []);

        // Skip spacer calculation if only one message
        if (allMessages.length <= 1) {
          setHeight(0);
          return;
        }

        const lastAssistantMessage = allMessages
          .reverse()
          .find(el => el.classList.contains('is-assistant')) as HTMLElement | null;

        const lastMessageHeight = lastAssistantMessage?.scrollHeight ?? 0;

        const paddingTop = 16; // Top padding for latest question
        const newHeight = Math.max(0, containerHeight - lastMessageHeight - paddingTop);

        // Only update if changed by >5px to avoid micro-adjustments
        setHeight(prev => (Math.abs(prev - newHeight) > 5 ? newHeight : prev));
      });
    };

    measure();

    // Observe size changes of container/messages and viewport changes
    const observers: Array<ResizeObserver> = [];
    const removeWindowListeners: Array<() => void> = [];

    // Guard for environments without these browser APIs
    const hasWindow = typeof window !== 'undefined';
    const hasResizeObserver = typeof ResizeObserver !== 'undefined';

    if (hasResizeObserver) {
      const containerObserver = new ResizeObserver(() => measure());
      const messagesObserver = new ResizeObserver(() => measure());
      containerObserver.observe(containerRef.current as Element);
      messagesObserver.observe(messagesRef.current as Element);
      observers.push(containerObserver, messagesObserver);
    }

    if (hasWindow) {
      const onWindowResize = () => measure();
      const onOrientationChange = () => measure();
      window.addEventListener('resize', onWindowResize, { passive: true });
      window.addEventListener('orientationchange', onOrientationChange);
      removeWindowListeners.push(() => window.removeEventListener('resize', onWindowResize));
      removeWindowListeners.push(() =>
        window.removeEventListener('orientationchange', onOrientationChange)
      );

      // VisualViewport reliably fires on virtual keyboard show/hide and zoom
      const vv = window.visualViewport;
      if (vv) {
        const onVvResize = () => measure();
        const onVvScroll = () => measure();
        vv.addEventListener('resize', onVvResize);
        vv.addEventListener('scroll', onVvScroll);
        removeWindowListeners.push(() => vv.removeEventListener('resize', onVvResize));
        removeWindowListeners.push(() => vv.removeEventListener('scroll', onVvScroll));
      }
    }

    return () => {
      if (rafRef.current !== undefined) {
        cancelAnimationFrame(rafRef.current);
      }
      for (const ro of observers) ro.disconnect();
      for (const remove of removeWindowListeners) remove();
    };
  }, [...dependencies, isMobile, messagesRef?.current, containerRef?.current]);

  return height;
}
