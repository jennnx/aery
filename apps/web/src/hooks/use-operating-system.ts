import { useMemo } from 'react';

export function useOperatingSystem() {
  const isMac = useMemo(() => {
    if (typeof navigator === 'undefined') return false;
    return /Mac|iPod|iPhone|iPad/.test(navigator.platform);
  }, []);

  const formatModShortcut = (key: string) =>
    isMac ? `⌘${key.toUpperCase()}` : `Ctrl+${key.toUpperCase()}`;

  return { isMac, formatModShortcut };
}
