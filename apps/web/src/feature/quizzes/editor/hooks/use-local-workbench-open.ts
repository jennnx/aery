import { useLocalStorage } from '@uidotdev/usehooks';

export function useLocalWorkbenchOpen() {
  return useLocalStorage<boolean>('aery:workbench:open', false);
}
