import { useLocalStorage } from '@uidotdev/usehooks';

export function useLocalQuestionsCollapsed() {
  return useLocalStorage<boolean>('aery:questions-panel:collapsed', false);
}
