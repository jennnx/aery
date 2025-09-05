import { create } from 'zustand';

export type CanvasTab = 'build' | 'logic' | 'leads' | 'settings';

// When in logic tab and quizType=eligibility, we allow focusing either the overall
// results configuration or a specific question's logic mapping.
export type LogicFocus =
  | { kind: 'results' }
  | { kind: 'question'; id: string }
  | null;

type CanvasUiState = {
  activeTab: CanvasTab;
  selectedQuestionId: string | null;
  leftPanelWidthPx: number;
  rightPanelWidthPx: number;
  logicFocus: LogicFocus;
};

type CanvasUiActions = {
  setActiveTab: (tab: CanvasTab) => void;
  selectQuestion: (id: string | null) => void;
  setLeftPanelWidth: (px: number) => void;
  setRightPanelWidth: (px: number) => void;
  jumpToBuildQuestion: (id: string) => void;
  jumpToLeads: () => void;
  focusLogicResults: () => void;
  focusLogicQuestion: (id: string) => void;
};

export type CanvasStore = CanvasUiState & CanvasUiActions;

const clampPx = (px: number, min = 240, max = 1200, fallback = 320) =>
  Number.isFinite(px) ? Math.min(max, Math.max(min, px)) : fallback;

export const useCanvasStore = create<CanvasStore>(set => ({
  activeTab: 'build',
  selectedQuestionId: null,
  leftPanelWidthPx: 320,
  rightPanelWidthPx: 320,
  logicFocus: null,

  setActiveTab: tab => set({ activeTab: tab }),
  selectQuestion: id => set({ selectedQuestionId: id }),
  setLeftPanelWidth: px => set({ leftPanelWidthPx: clampPx(px) }),
  setRightPanelWidth: px => set({ rightPanelWidthPx: clampPx(px) }),
  jumpToBuildQuestion: id =>
    set({ activeTab: 'build', selectedQuestionId: id }),
  jumpToLeads: () => set({ activeTab: 'leads' }),
  focusLogicResults: () =>
    set({ activeTab: 'logic', logicFocus: { kind: 'results' } }),
  focusLogicQuestion: id =>
    set({ activeTab: 'logic', logicFocus: { kind: 'question', id } }),
}));
