import { create } from "zustand";
import type { QuizReleasePayload, Question } from "@aery/types";

type SingleAnswer = string;
type MultiAnswer = Array<string>;
type LikertAnswer = number;
type ShortTextTextAnswer = string;
type ShortTextNumberAnswer = number;

export type Answer =
  | SingleAnswer
  | MultiAnswer
  | LikertAnswer
  | ShortTextTextAnswer
  | ShortTextNumberAnswer;

export type RuntimePhase = "welcome" | "inProgress" | "leadGate" | "result";

type QuizRuntimeState = {
  payload: QuizReleasePayload | null;
  phase: RuntimePhase | null;
  currentIndex: number;
  answers: Array<Answer | null>;
  startedAt: number | null;
  completedAt: number | null;
  leadGateCompleted: boolean;
};

type QuizRuntimeActions = {
  initialize: (payload: QuizReleasePayload) => void;
  start: () => void;
  setAnswer: (index: number, answer: Answer | null) => void;
  next: () => void;
  back: () => void;
  completeLeadGate: () => void;
  skipLeadGate: () => void;
  reset: () => void;
};

export type QuizRuntimeStore = QuizRuntimeState & QuizRuntimeActions;

function buildInitialAnswers(
  payload: QuizReleasePayload,
): Array<Answer | null> {
  return Array.from({ length: payload.Q.length }, () => null);
}

function leadGateEnabled(payload: QuizReleasePayload): boolean {
  return Boolean(payload.C.leadGate?.enabled);
}

function leadGateIndex(payload: QuizReleasePayload): number | null {
  const idx = payload.C.leadGate?.leadGateShowBeforeIndex;
  return idx === undefined ? null : idx;
}

export const useQuizRuntimeStore = create<QuizRuntimeStore>((set, get) => ({
  payload: null,
  phase: null,
  currentIndex: 0,
  answers: [],
  startedAt: null,
  completedAt: null,
  leadGateCompleted: false,

  initialize: (payload) => {
    const hasWelcome = Boolean(payload.C?.welcome);
    set({
      payload,
      phase: hasWelcome ? "welcome" : "inProgress",
      currentIndex: 0,
      answers: buildInitialAnswers(payload),
      startedAt: hasWelcome ? null : Date.now(),
      completedAt: null,
      leadGateCompleted: false,
    });
  },

  start: () => {
    const state = get();
    if (!state.payload) return;
    const lgIdx = leadGateIndex(state.payload);
    if (
      leadGateEnabled(state.payload) &&
      !state.leadGateCompleted &&
      lgIdx === 0
    ) {
      // Show lead gate before first question
      set({ phase: "leadGate", currentIndex: 0, startedAt: Date.now() });
      return;
    }
    set({ phase: "inProgress", currentIndex: 0, startedAt: Date.now() });
  },

  setAnswer: (index, answer) => {
    const state = get();
    const next = state.answers.slice();
    next[index] = answer;
    set({ answers: next });
  },

  next: () => {
    const state = get();
    const { payload, phase, currentIndex } = state;
    if (!payload) return;

    if (phase === "inProgress") {
      const lastIndex = payload.Q.length - 1;
      const nextIndex = currentIndex + 1;
      // If we have more questions and the lead gate is positioned before nextIndex, show it
      const lgIdx = leadGateIndex(payload);
      if (
        leadGateEnabled(payload) &&
        !state.leadGateCompleted &&
        lgIdx !== null &&
        nextIndex === lgIdx
      ) {
        set({ phase: "leadGate", currentIndex: lgIdx });
        return;
      }
      if (currentIndex < lastIndex) {
        set({ currentIndex: nextIndex });
        return;
      }
      // We're past the last question; check if we should show the lead gate after last
      if (
        leadGateEnabled(payload) &&
        !state.leadGateCompleted &&
        lgIdx === null
      ) {
        set({ phase: "leadGate" });
      } else {
        set({ phase: "result", completedAt: Date.now() });
      }
      return;
    }

    if (phase === "leadGate") {
      // Default continue handler moves to result if we were at end, otherwise back to question at currentIndex
      const lastIndex = payload.Q.length - 1;
      if (get().currentIndex > lastIndex) {
        set({ phase: "result", completedAt: Date.now() });
      } else {
        set({ phase: "inProgress" });
      }
    }
  },

  back: () => {
    const state = get();
    const { phase, currentIndex, payload } = state;
    if (phase === "inProgress") {
      if (currentIndex > 0) {
        set({ currentIndex: currentIndex - 1 });
        return;
      }
      set({ phase: "welcome" });
      return;
    }
    if (phase === "leadGate") {
      if (!payload) return;
      const lgIdx = leadGateIndex(payload);
      if (lgIdx === 0) {
        set({ phase: "welcome" });
        return;
      }
      const target = Math.max(
        0,
        Math.min(currentIndex - 1, payload.Q.length - 1),
      );
      set({ phase: "inProgress", currentIndex: target });
      return;
    }
    if (phase === "result") {
      if (payload) {
        set({
          phase: "inProgress",
          currentIndex: payload.Q.length - 1,
          completedAt: null,
        });
      }
    }
  },

  completeLeadGate: () => {
    const state = get();
    if (!state.payload) return;
    const payload = state.payload;
    const lastIndex = payload.Q.length - 1;
    const lgIdx = leadGateIndex(payload);
    // Mark completed so we don't re-enter the gate
    set({ leadGateCompleted: true });
    if (lgIdx === null || state.currentIndex > lastIndex) {
      set({ phase: "result", completedAt: Date.now() });
    } else {
      set({ phase: "inProgress" });
    }
  },

  skipLeadGate: () => {
    const state = get();
    if (!state.payload) return;
    // For optional lead gates only; caller should ensure it's allowed
    set({ leadGateCompleted: true });
    const payload = state.payload;
    const lastIndex = payload.Q.length - 1;
    if (leadGateIndex(payload) === null || state.currentIndex > lastIndex) {
      set({ phase: "result", completedAt: Date.now() });
    } else {
      set({ phase: "inProgress" });
    }
  },

  reset: () => {
    set({
      payload: null,
      phase: null,
      currentIndex: 0,
      answers: [],
      startedAt: null,
      completedAt: null,
      leadGateCompleted: false,
    });
  },
}));

export function getCurrentQuestion(
  payload: QuizReleasePayload | null,
  index: number,
): Question | null {
  if (!payload) return null;
  const q = payload.Q[index];
  return q ?? null;
}
