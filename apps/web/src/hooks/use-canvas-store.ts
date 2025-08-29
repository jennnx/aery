import { create } from "zustand";

export type CanvasTab = "build" | "logic" | "leads" | "settings";

type CanvasUiState = {
  activeTab: CanvasTab;
  selectedQuestionId: string | null;
  leftPanelWidthPx: number;
  rightPanelWidthPx: number;
};

type CanvasUiActions = {
  setActiveTab: (tab: CanvasTab) => void;
  selectQuestion: (id: string | null) => void;
  setLeftPanelWidth: (px: number) => void;
  setRightPanelWidth: (px: number) => void;
  jumpToBuildQuestion: (id: string) => void;
  jumpToLeads: () => void;
};

export type CanvasStore = CanvasUiState & CanvasUiActions;

const clampPx = (px: number, min = 240, max = 1200, fallback = 320) =>
  Number.isFinite(px) ? Math.min(max, Math.max(min, px)) : fallback;

export const useCanvasStore = create<CanvasStore>((set) => ({
  activeTab: "build",
  selectedQuestionId: null,
  leftPanelWidthPx: 320,
  rightPanelWidthPx: 320,

  setActiveTab: (tab) => set({ activeTab: tab }),
  selectQuestion: (id) => set({ selectedQuestionId: id }),
  setLeftPanelWidth: (px) => set({ leftPanelWidthPx: clampPx(px) }),
  setRightPanelWidth: (px) => set({ rightPanelWidthPx: clampPx(px) }),
  jumpToBuildQuestion: (id) =>
    set({ activeTab: "build", selectedQuestionId: id }),
  jumpToLeads: () => set({ activeTab: "leads" }),
}));
