import type { Id } from '@aery/backend/_generated/dataModel';
import { create } from 'zustand';

type WorkbenchState = {
  currentChatId: Id<'quizEditChats'> | null;
};

type WorkbenchActions = {
  setChatId: (chatId: Id<'quizEditChats'> | null) => void;
};

export type WorkbenchStore = WorkbenchState & WorkbenchActions;

export const useWorkbenchStore = create<WorkbenchStore>(set => ({
  currentChatId: null,
  setChatId: chatId => set({ currentChatId: chatId }),
}));
