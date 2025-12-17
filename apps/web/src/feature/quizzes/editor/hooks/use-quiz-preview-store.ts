import type { Answer, QuizReleasePayload } from '@aery/types';
import { create } from 'zustand';

export type PreviewPhase = 'welcome' | 'inProgress' | 'complete';

type QuizPreviewState = {
  payload: QuizReleasePayload | null;
  phase: PreviewPhase | null;
  currentIndex: number;
  answers: Array<Answer | null>;
  resultCode: string | null;
  isGeneratingResult: boolean;
  hasRecordedSubmission: boolean;
  submissionData: string | null;
  leadScore: number | string | null;
  notes: string | null;
  resultGenerationMs: number | null;
};

type QuizPreviewActions = {
  initialize: (payload: QuizReleasePayload) => void;
  start: () => void;
  setAnswer: (index: number, answer: Answer | null) => void;
  next: () => void;
  back: () => void;
  showComplete: () => void;
  reset: () => void;
  setSubmissionPreview: (submissionPreview: string) => void;
  setLeadPreview: (lead: { leadScore: number | string | null; notes: string | null }) => void;
  /** Called when streaming completes to store the final result code */
  setStreamResult: (result: { code: string; reasoningText: string; rawMdxText: string }) => void;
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
  hasRecordedSubmission: false,
  submissionData: null,
  leadScore: null,
  notes: null,
  resultGenerationMs: null,

  initialize: payload => {
    const hasWelcome = payload.C.welcome.enabled;
    set({
      payload,
      phase: hasWelcome ? 'welcome' : 'inProgress',
      currentIndex: 0,
      answers: buildInitialAnswers(payload),
      resultCode: null,
      isGeneratingResult: false,
      hasRecordedSubmission: false,
      submissionData: null,
      leadScore: null,
      notes: null,
      resultGenerationMs: null,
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

  back: () => {
    const state = get();
    const { phase, currentIndex, payload } = state;
    if (phase === 'inProgress') {
      if (currentIndex > 0) {
        set({ currentIndex: currentIndex - 1 });
        return;
      }
      if (payload?.C.welcome.enabled) {
        set({ phase: 'welcome' });
      }
      return;
    }
    // If we want to return from result to quiz, logic would go here
    if (phase === 'complete' && payload) {
      set({
        phase: 'inProgress',
        currentIndex: payload.Q.length - 1,
      });
    }
  },

  showComplete: () => {
    set({ phase: 'complete' });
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
        hasRecordedSubmission: false,
        submissionData: null,
        leadScore: null,
        notes: null,
        resultGenerationMs: null,
      });
    }
  },

  setSubmissionPreview: submissionPreview => {
    set({ hasRecordedSubmission: true, submissionData: submissionPreview });
  },

  setLeadPreview: ({ leadScore, notes }) => {
    set({ leadScore, notes });
  },

  setStreamResult: ({ code }) => {
    set({
      resultCode: code,
      isGeneratingResult: false,
    });
  },
}));
