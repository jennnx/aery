import { create } from 'zustand';
import { readWorkbenchOpen, writeWorkbenchOpen } from './workbench-storage';

export const EDITOR_TABS = ['build', 'design', 'results', 'leads', 'share'] as const;
export type EditorTab = (typeof EDITOR_TABS)[number];

type EditorUiState = {
  activeTab: EditorTab;
  selectedQuestionId: string | null;
  selectedWelcome: boolean;
  leftPanelWidthPx: number;
  rightPanelWidthPx: number;
  isWorkbenchOpen: boolean;
};

type EditorUiActions = {
  setActiveTab: (tab: EditorTab) => void;
  selectQuestion: (id: string) => void;
  selectWelcome: () => void;
  setLeftPanelWidth: (px: number) => void;
  setRightPanelWidth: (px: number) => void;
  jumpToBuildQuestion: (id: string) => void;
  jumpToWelcome: () => void;
  jumpToLeads: () => void;
  clearSelectionIfMatches: (id: string) => void;
  toggleWorkbench: () => void;
};

export type EditorStore = EditorUiState & EditorUiActions;

const clampPx = (px: number, min = 240, max = 1200, fallback = 320) =>
  Number.isFinite(px) ? Math.min(max, Math.max(min, px)) : fallback;

export const useEditorStore = create<EditorStore>(set => ({
  activeTab: 'build',
  selectedQuestionId: null,
  selectedWelcome: false,
  leftPanelWidthPx: 320,
  rightPanelWidthPx: 320,
  isWorkbenchOpen: readWorkbenchOpen(),

  setActiveTab: tab => set({ activeTab: tab }),
  selectQuestion: id => set({ selectedQuestionId: id, selectedWelcome: false }),
  selectWelcome: () => set({ selectedWelcome: true, selectedQuestionId: null }),
  setLeftPanelWidth: px => set({ leftPanelWidthPx: clampPx(px) }),
  setRightPanelWidth: px => set({ rightPanelWidthPx: clampPx(px) }),
  jumpToBuildQuestion: id =>
    set({ activeTab: 'build', selectedQuestionId: id, selectedWelcome: false }),
  jumpToWelcome: () =>
    set({
      activeTab: 'build',
      selectedQuestionId: null,
      selectedWelcome: true,
    }),
  jumpToLeads: () => set({ activeTab: 'leads' }),
  clearSelectionIfMatches: id =>
    set(state => ({
      selectedQuestionId: state.selectedQuestionId === id ? null : state.selectedQuestionId,
    })),
  toggleWorkbench: () =>
    set(state => {
      const next = !state.isWorkbenchOpen;
      writeWorkbenchOpen(next);
      return { isWorkbenchOpen: next };
    }),
}));
