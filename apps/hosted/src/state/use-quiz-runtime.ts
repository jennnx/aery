import { create } from 'zustand';
import type { QuizReleasePayload, Question } from '@aery/types';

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

export type RuntimePhase = 'welcome' | 'inProgress' | 'result';

type QuizRuntimeState = {
  payload: QuizReleasePayload | null;
  phase: RuntimePhase | null;
  currentIndex: number;
  answers: Array<Answer | null>;
  startedAt: number | null;
  completedAt: number | null;
};

type QuizRuntimeActions = {
  initialize: (payload: QuizReleasePayload) => void;
  start: () => void;
  setAnswer: (index: number, answer: Answer | null) => void;
  next: () => void;
  back: () => void;
  reset: () => void;
};

export type QuizRuntimeStore = QuizRuntimeState & QuizRuntimeActions;

function buildInitialAnswers(
  payload: QuizReleasePayload
): Array<Answer | null> {
  return Array.from({ length: payload.Q.length }, () => null);
}

export const useQuizRuntimeStore = create<QuizRuntimeStore>((set, get) => ({
  payload: null,
  phase: null,
  currentIndex: 0,
  answers: [],
  startedAt: null,
  completedAt: null,

  initialize: payload => {
    const hasWelcome = Boolean(payload.C?.welcome);
    set({
      payload,
      phase: hasWelcome ? 'welcome' : 'inProgress',
      currentIndex: 0,
      answers: buildInitialAnswers(payload),
      startedAt: hasWelcome ? null : Date.now(),
      completedAt: null,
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
      const lastIndex = payload.Q.length - 1;
      const nextIndex = currentIndex + 1;
      if (currentIndex < lastIndex) {
        set({ currentIndex: nextIndex });
        return;
      }
      set({ phase: 'result', completedAt: Date.now() });
      return;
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
      set({ phase: 'welcome' });
      return;
    }
    if (phase === 'result') {
      if (payload) {
        set({
          phase: 'inProgress',
          currentIndex: payload.Q.length - 1,
          completedAt: null,
        });
      }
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
    });
  },
}));

export function getCurrentQuestion(
  payload: QuizReleasePayload | null,
  index: number
): Question | null {
  if (!payload) return null;
  const q = payload.Q[index];
  return q ?? null;
}
