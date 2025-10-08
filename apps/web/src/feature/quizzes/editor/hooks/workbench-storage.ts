const WORKBENCH_KEY = 'aery:workbench:open';

export function readWorkbenchOpen(): boolean {
  try {
    const raw =
      typeof window !== 'undefined'
        ? window.localStorage.getItem(WORKBENCH_KEY)
        : null;
    if (raw === null) return false;
    return raw === 'true';
  } catch {
    return false;
  }
}

export function writeWorkbenchOpen(isOpen: boolean): void {
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(WORKBENCH_KEY, String(isOpen));
    }
  } catch {
    // Ignore storage errors
  }
}
