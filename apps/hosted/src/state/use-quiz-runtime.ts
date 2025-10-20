import type { Answer, QuestionRelease, QuizReleasePayload } from '@aery/types';
import { create } from 'zustand';

export type RuntimePhase = 'welcome' | 'inProgress' | 'splash' | 'result';

type QuizRuntimeState = {
  payload: QuizReleasePayload | null;
  phase: RuntimePhase | null;
  currentIndex: number;
  answers: Array<Answer | null>;
  startedAt: number | null;
  completedAt: number | null;
  resultCode: string | null;
  isGeneratingResult: boolean;
};

type QuizRuntimeActions = {
  initialize: (payload: QuizReleasePayload) => void;
  start: () => void;
  setAnswer: (index: number, answer: Answer | null) => void;
  next: () => void;
  back: () => void;
  showSplash: () => void;
  showResult: () => void;
  setResultCode: (code: string) => void;
  setIsGeneratingResult: (loading: boolean) => void;
  reset: () => void;
};

export type QuizRuntimeStore = QuizRuntimeState & QuizRuntimeActions;

function buildInitialAnswers(payload: QuizReleasePayload): Array<Answer | null> {
  return Array.from({ length: payload.Q.length }, () => null);
}

export const useQuizRuntimeStore = create<QuizRuntimeStore>((set, get) => ({
  payload: null,
  phase: null,
  currentIndex: 0,
  answers: [],
  startedAt: null,
  completedAt: null,
  resultCode: null,
  isGeneratingResult: false,

  initialize: payload => {
    const hasWelcome = payload.C.welcome.enabled;
    set({
      payload,
      phase: hasWelcome ? 'welcome' : 'inProgress',
      currentIndex: 0,
      answers: buildInitialAnswers(payload),
      startedAt: hasWelcome ? null : Date.now(),
      completedAt: null,
      resultCode: null,
      isGeneratingResult: false,
    });
  },

  start: () => {
    const state = get();
    if (!state.payload) return;
    set({ phase: 'inProgress', currentIndex: 0, startedAt: Date.now() });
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

    if (phase === 'inProgress') {
      const nextIndex = currentIndex + 1;
      // Always advance to next index (even beyond last question)
      // This makes getCurrentQuestion() return null after the last question
      // which triggers the completion CTA
      set({ currentIndex: nextIndex });
    }
  },

  back: () => {
    const state = get();
    const { phase, currentIndex, payload } = state;
    if (phase === 'inProgress') {
      if (currentIndex > 0) {
        set({ currentIndex: currentIndex - 1 });
        return;
      }
      if (payload?.C.welcome.enabled) {
        set({ phase: 'welcome', startedAt: null });
      }
      return;
    }
    if (phase === 'result' && payload) {
      set({
        phase: 'inProgress',
        currentIndex: payload.Q.length - 1,
        completedAt: null,
      });
    }
  },

  showSplash: () => {
    set({ phase: 'splash' });
  },

  showResult: () => {
    set({ phase: 'result', completedAt: Date.now() });
  },

  setResultCode: code => {
    set({ resultCode: code });
  },

  setIsGeneratingResult: loading => {
    set({ isGeneratingResult: loading });
  },

  reset: () => {
    set({
      payload: null,
      phase: null,
      currentIndex: 0,
      answers: [],
      startedAt: null,
      completedAt: null,
      resultCode: null,
      isGeneratingResult: false,
    });
  },
}));

export function getCurrentQuestion(
  payload: QuizReleasePayload | null,
  index: number
): QuestionRelease | null {
  if (!payload) return null;
  const q = payload.Q[index];
  return q ?? null;
}
