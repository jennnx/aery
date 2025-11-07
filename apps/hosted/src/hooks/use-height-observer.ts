import { useEffect, useRef } from 'react';

/**
 * Hook to observe element height changes using ResizeObserver.
 * Calls the provided callback whenever the observed element's height changes.
 */

interface UseHeightObserverOptions {
  onHeightChange: (height: number) => void;
  debounceMs?: number;
  disabled?: boolean;
}

export function useHeightObserver(
  elementRef: React.RefObject<HTMLElement | null>,
  options: UseHeightObserverOptions
): void {
  const { onHeightChange, debounceMs = 150, disabled } = options;
  const debounceTimerRef = useRef<number | null>(null);
  const lastHeightRef = useRef<number>(0);
  const callbackRef = useRef(onHeightChange);

  // Keep callback ref up-to-date without triggering effect re-runs
  useEffect(() => {
    if (disabled) return;
    callbackRef.current = onHeightChange;
  }, [onHeightChange, disabled]);

  // Track the current DOM node so the observer re-attaches when the ref target changes
  const element = elementRef.current;

  useEffect(() => {
    if (disabled) return;
    if (!element) return;

    const observer = new ResizeObserver(entries => {
      for (const entry of entries) {
        // Use scrollHeight for full content height including overflow
        const newHeight = (entry.target as HTMLElement).scrollHeight;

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
    const emitInitial = () => {
      const initialHeight = element.scrollHeight;
      lastHeightRef.current = initialHeight;
      callbackRef.current(initialHeight);
    };
    emitInitial();

    // Ensure late-loading assets (fonts/images) trigger a re-measure
    // Fonts
    try {
      // Some browsers may not support document.fonts
      const fonts: FontFaceSet | undefined = document.fonts;
      if (fonts && typeof fonts.ready?.then === 'function') {
        void fonts.ready.then(() => {
          // Recalculate after fonts are ready
          emitInitial();
        });
      }
    } catch {
      // ignore
    }
    // Images
    const handleWindowLoad = () => emitInitial();
    window.addEventListener('load', handleWindowLoad);

    return () => {
      observer.disconnect();
      window.removeEventListener('load', handleWindowLoad);
      if (debounceTimerRef.current !== null) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [element, debounceMs, disabled]);
}
