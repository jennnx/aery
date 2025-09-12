import { create } from 'zustand';

export const EDITOR_TABS = ['build', 'design', 'logic', 'leads'] as const;
export type EditorTab = (typeof EDITOR_TABS)[number];

// When in logic tab and quizType=eligibility, we allow focusing either the overall
// results configuration or a specific question's logic mapping.
export type LogicFocus =
  | { kind: 'results' }
  | { kind: 'question'; id: string }
  | null;

type EditorUiState = {
  activeTab: EditorTab;
  selectedQuestionId: string | null;
  leftPanelWidthPx: number;
  rightPanelWidthPx: number;
  logicFocus: LogicFocus;
};

type EditorUiActions = {
  setActiveTab: (tab: EditorTab) => void;
  selectQuestion: (id: string | null) => void;
  setLeftPanelWidth: (px: number) => void;
  setRightPanelWidth: (px: number) => void;
  jumpToBuildQuestion: (id: string) => void;
  jumpToLeads: () => void;
  focusLogicResults: () => void;
  focusLogicQuestion: (id: string) => void;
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
  logicFocus: null,

  setActiveTab: tab =>
    set(s => ({
      activeTab: tab,
      logicFocus: tab === 'logic' ? s.logicFocus : null,
    })),
  selectQuestion: id => set({ selectedQuestionId: id }),
  setLeftPanelWidth: px => set({ leftPanelWidthPx: clampPx(px) }),
  setRightPanelWidth: px => set({ rightPanelWidthPx: clampPx(px) }),
  jumpToBuildQuestion: id =>
    set({ activeTab: 'build', selectedQuestionId: id }),
  jumpToLeads: () => set({ activeTab: 'leads' }),
  focusLogicResults: () =>
    set({ activeTab: 'logic', logicFocus: { kind: 'results' } as const }),
  focusLogicQuestion: id =>
    set({ activeTab: 'logic', logicFocus: { kind: 'question', id } as const }),
  clearSelectionIfMatches: id =>
    set(state => ({
      selectedQuestionId:
        state.selectedQuestionId === id ? null : state.selectedQuestionId,
      logicFocus:
        state.logicFocus?.kind === 'question' && state.logicFocus.id === id
          ? null
          : state.logicFocus,
    })),
}));
