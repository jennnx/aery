import type { api } from '@aery/backend/_generated/api';
import type { Id } from '@aery/backend/types';
import type { Answer, QuizReleasePayload } from '@aery/types';
import type { useAction, useMutation } from 'convex/react';
import { create } from 'zustand';

export type PreviewPhase = 'welcome' | 'inProgress' | 'splash' | 'complete';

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
};

type GenerateResultPreviewFn = ReturnType<
  typeof useAction<typeof api.runtime.actions.generateQuizResultPreview>
>;

type StoreSubmissionFn = ReturnType<
  typeof useMutation<typeof api.runtime.mutations.previewStoreSubmission>
>;

type QuizPreviewActions = {
  initialize: (payload: QuizReleasePayload) => void;
  start: () => void;
  setAnswer: (index: number, answer: Answer | null) => void;
  next: () => void;
  showSplash: () => void;
  showComplete: () => void;
  generateAndRecordResult: (params: {
    quizId: Id<'quizzes'>;
    draftId: Id<'quizDrafts'>;
    generateResultPreview: GenerateResultPreviewFn;
    storeSubmission: StoreSubmissionFn;
  }) => Promise<void>;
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
  hasRecordedSubmission: false,
  submissionData: null,
  leadScore: null,
  notes: null,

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

  generateAndRecordResult: async ({ quizId, draftId, generateResultPreview, storeSubmission }) => {
    const state = get();

    // Guard: don't run if already generating or already recorded
    if (state.isGeneratingResult || state.hasRecordedSubmission) {
      return;
    }

    set({ isGeneratingResult: true });

    try {
      // Normalize answers (undefined → null)
      const normalizedAnswers = state.answers.map(answer => (answer === undefined ? null : answer));

      // Generate result (now includes lead data)
      const result = await generateResultPreview({ quizId, answers: normalizedAnswers });

      // Update result code, lead data, and stop loading (let UI render immediately)
      set({
        resultCode: result.code,
        leadScore: result.leadScore,
        notes: result.notes ?? null,
        isGeneratingResult: false,
      });

      // Record submission in background (don't block UI rendering)
      if (result.content) {
        storeSubmission({
          submission: {
            flow: 'preview',
            draftId,
            answers: normalizedAnswers,
            resultMdx: result.content,
          },
        })
          .then(response => {
            if (response) {
              set({ hasRecordedSubmission: true, submissionData: response.submissionPreview });
            }
          })
          .catch(error => {
            console.error('Failed to record submission:', error);
          });
      }
    } catch (error) {
      console.error('Failed to generate result:', error);
      set({ isGeneratingResult: false });
    }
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
      });
    }
  },
}));
