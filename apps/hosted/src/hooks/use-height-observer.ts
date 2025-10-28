import { useEffect, useRef } from 'react';

/**
 * Hook to observe element height changes using ResizeObserver.
 * Calls the provided callback whenever the observed element's height changes.
 */

interface UseHeightObserverOptions {
  onHeightChange: (height: number) => void;
  debounceMs?: number;
}

export function useHeightObserver(
  elementRef: React.RefObject<HTMLElement | null>,
  options: UseHeightObserverOptions
): void {
  const { onHeightChange, debounceMs = 150 } = options;
  const debounceTimerRef = useRef<number | null>(null);
  const lastHeightRef = useRef<number>(0);
  const callbackRef = useRef(onHeightChange);

  // Keep callback ref up-to-date without triggering effect re-runs
  useEffect(() => {
    callbackRef.current = onHeightChange;
  }, [onHeightChange]);

  useEffect(() => {
    const element = elementRef.current;
    if (!element) return;

    const observer = new ResizeObserver(entries => {
      for (const entry of entries) {
        // Use scrollHeight for full content height including overflow
        const newHeight = entry.target.scrollHeight;

        // Only trigger callback if height actually changed
        if (newHeight === lastHeightRef.current) continue;
        lastHeightRef.current = newHeight;

        // Debounce the callback to avoid excessive updates
        if (debounceTimerRef.current !== null) {
          clearTimeout(debounceTimerRef.current);
        }

        debounceTimerRef.current = window.setTimeout(() => {
          callbackRef.current(newHeight);
          debounceTimerRef.current = null;
        }, debounceMs);
      }
    });

    observer.observe(element);

    // Send initial height immediately
    const initialHeight = element.scrollHeight;
    lastHeightRef.current = initialHeight;
    callbackRef.current(initialHeight);

    return () => {
      observer.disconnect();
      if (debounceTimerRef.current !== null) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [elementRef, debounceMs]);
}
