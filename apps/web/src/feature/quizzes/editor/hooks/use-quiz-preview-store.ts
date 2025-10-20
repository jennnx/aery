import type { Answer, QuizReleasePayload } from '@aery/types';
import { create } from 'zustand';

export type PreviewPhase = 'welcome' | 'inProgress' | 'splash' | 'complete';

type QuizPreviewState = {
  payload: QuizReleasePayload | null;
  phase: PreviewPhase | null;
  currentIndex: number;
  answers: Array<Answer | null>;
  resultCode: string | null;
  isGeneratingResult: boolean;
};

type QuizPreviewActions = {
  initialize: (payload: QuizReleasePayload) => void;
  start: () => void;
  setAnswer: (index: number, answer: Answer | null) => void;
  next: () => void;
  showSplash: () => void;
  showComplete: () => void;
  setResultCode: (code: string) => void;
  setIsGeneratingResult: (loading: boolean) => void;
  reset: () => void;
};

export type QuizPreviewStore = QuizPreviewState & QuizPreviewActions;

function buildInitialAnswers(payload: QuizReleasePayload): Array<Answer | null> {
  return Array.from({ length: payload.Q.length }, () => null);
}

export const useQuizPreviewStore = create<QuizPreviewStore>((set, get) => ({
  payload: null,
  phase: null,
  currentIndex: 0,
  answers: [],
  resultCode: null,
  isGeneratingResult: false,

  initialize: payload => {
    const hasWelcome = payload.C.welcome.enabled;
    set({
      payload,
      phase: hasWelcome ? 'welcome' : 'inProgress',
      currentIndex: 0,
      answers: buildInitialAnswers(payload),
      resultCode: null,
      isGeneratingResult: false,
    });
  },

  start: () => {
    set({ phase: 'inProgress', currentIndex: 0 });
  },

  setAnswer: (index, answer) => {
    const state = get();
    const next = state.answers.slice();
    next[index] = answer;
    set({ answers: next });
  },

  next: () => {
    const state = get();
    if (state.phase === 'inProgress') {
      set({ currentIndex: state.currentIndex + 1 });
    }
  },

  showSplash: () => {
    set({ phase: 'splash' });
  },

  showComplete: () => {
    set({ phase: 'complete' });
  },

  setResultCode: code => {
    set({ resultCode: code });
  },

  setIsGeneratingResult: loading => {
    set({ isGeneratingResult: loading });
  },

  reset: () => {
    const payload = get().payload;
    if (payload) {
      const hasWelcome = payload.C.welcome.enabled;
      set({
        phase: hasWelcome ? 'welcome' : 'inProgress',
        currentIndex: 0,
        answers: buildInitialAnswers(payload),
        resultCode: null,
        isGeneratingResult: false,
      });
    }
  },
}));
