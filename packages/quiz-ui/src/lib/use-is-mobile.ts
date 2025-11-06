import { useEffect, useState } from 'react';

const SM_BREAKPOINT = 640; // Match Tailwind sm: breakpoint

/**
 * Detects if the viewport is mobile-sized (< 640px)
 * Matches Tailwind's sm: breakpoint
 */
export function useIsMobile(): boolean {
  const [isMobile, setIsMobile] = useState<boolean>(false);

  useEffect(() => {
    const mql = window.matchMedia(`(max-width: ${SM_BREAKPOINT - 1}px)`);
    const onChange = () => setIsMobile(window.innerWidth < SM_BREAKPOINT);

    mql.addEventListener('change', onChange);
    onChange(); // Set initial value

    return () => mql.removeEventListener('change', onChange);
  }, []);

  return isMobile;
}
