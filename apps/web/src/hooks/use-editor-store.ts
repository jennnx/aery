import { create } from 'zustand';

export const EDITOR_TABS = ['build', 'design', 'results', 'leads'] as const;
export type EditorTab = (typeof EDITOR_TABS)[number];

type EditorUiState = {
  activeTab: EditorTab;
  selectedQuestionId: string | null;
  leftPanelWidthPx: number;
  rightPanelWidthPx: number;
};

type EditorUiActions = {
  setActiveTab: (tab: EditorTab) => void;
  selectQuestion: (id: string | null) => void;
  setLeftPanelWidth: (px: number) => void;
  setRightPanelWidth: (px: number) => void;
  jumpToBuildQuestion: (id: string) => void;
  jumpToLeads: () => void;
  clearSelectionIfMatches: (id: string) => void;
};

export type EditorStore = EditorUiState & EditorUiActions;

const clampPx = (px: number, min = 240, max = 1200, fallback = 320) =>
  Number.isFinite(px) ? Math.min(max, Math.max(min, px)) : fallback;

export const useEditorStore = create<EditorStore>(set => ({
  activeTab: 'build',
  selectedQuestionId: null,
  leftPanelWidthPx: 320,
  rightPanelWidthPx: 320,

  setActiveTab: tab => set({ activeTab: tab }),
  selectQuestion: id => set({ selectedQuestionId: id }),
  setLeftPanelWidth: px => set({ leftPanelWidthPx: clampPx(px) }),
  setRightPanelWidth: px => set({ rightPanelWidthPx: clampPx(px) }),
  jumpToBuildQuestion: id =>
    set({ activeTab: 'build', selectedQuestionId: id }),
  jumpToLeads: () => set({ activeTab: 'leads' }),
  clearSelectionIfMatches: id =>
    set(state => ({
      selectedQuestionId:
        state.selectedQuestionId === id ? null : state.selectedQuestionId,
    })),
}));
