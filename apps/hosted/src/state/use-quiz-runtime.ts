import type { api } from '@aery/backend/_generated/api';
import type { Id } from '@aery/backend/types';
import type { Answer, QuestionRelease, QuizReleasePayload } from '@aery/types';
import type { ReactAction, ReactMutation } from 'convex/react';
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
  hasRecordedSubmission: boolean;
  sessionId: Id<'quizSessions'> | null;
  delivery: 'hosted' | 'embed' | null;
  hasMarkedStart: boolean;
};

type GenerateResultFn = ReactAction<typeof api.runtime.actions.generateQuizResult>;

type StoreSubmissionFn = ReactMutation<typeof api.runtime.mutations.storeSubmission>;

type CreateSessionFn = ReactMutation<typeof api.runtime.mutations.createSession>;

type StartSessionFn = ReactMutation<typeof api.runtime.mutations.startSession>;

type QuizRuntimeActions = {
  initialize: (payload: QuizReleasePayload) => void;
  start: () => void;
  setAnswer: (index: number, answer: Answer | null) => void;
  next: () => void;
  back: () => void;
  showSplash: () => void;
  showResult: () => void;
  generateAndRecordResult: (params: {
    releaseId: Id<'quizReleases'>;
    generateResult: GenerateResultFn;
    storeSubmission: StoreSubmissionFn;
  }) => Promise<void>;
  ensureSession: (params: {
    releaseId: Id<'quizReleases'>;
    delivery: 'hosted' | 'embed';
    createSession: CreateSessionFn;
  }) => Promise<void>;
  markStartIfNeeded: (params: {
    releaseId: Id<'quizReleases'>;
    delivery: 'hosted' | 'embed';
    createSession: CreateSessionFn;
    startSession: StartSessionFn;
  }) => Promise<void>;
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
  hasRecordedSubmission: false,
  sessionId: null,
  delivery: null,
  hasMarkedStart: false,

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
      hasRecordedSubmission: false,
      sessionId: null,
      delivery: null,
      hasMarkedStart: false,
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

  generateAndRecordResult: async ({ releaseId, generateResult, storeSubmission }) => {
    const state = get();

    // Guard: don't run if already generating or already recorded
    if (state.isGeneratingResult || state.hasRecordedSubmission) {
      return;
    }

    set({ isGeneratingResult: true });

    try {
      // Normalize answers (undefined → null)
      const normalizedAnswers = state.answers.map(answer => (answer === undefined ? null : answer));

      // Generate result
      const result = await generateResult({
        releaseId,
        answers: normalizedAnswers,
        sessionId: get().sessionId ?? undefined,
      });

      // Update result code and stop loading (let UI render immediately)
      set({ resultCode: result.code, isGeneratingResult: false });

      // Record submission in background (don't block UI rendering)
      if (result.content) {
        const delivery = state.delivery ?? (window.self === window.top ? 'hosted' : 'embed');
        const sessionId = state.sessionId;
        if (!sessionId) {
          console.error('Missing sessionId; cannot record submission');
          return;
        }
        storeSubmission({
          submission: {
            flow: 'hosted',
            releaseId,
            sessionId,
            delivery,
            answers: normalizedAnswers,
            resultMdx: result.content,
          },
        })
          .then(() => {
            set({ hasRecordedSubmission: true });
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

  ensureSession: async ({ releaseId, delivery, createSession }) => {
    const state = get();
    if (state.sessionId) return;
    try {
      const { sessionId } = await createSession(buildCreateSessionArgs(releaseId, delivery));
      set({ sessionId, delivery });
    } catch (error) {
      console.error('Failed to create session:', error);
    }
  },

  markStartIfNeeded: async ({ releaseId, delivery, createSession, startSession }) => {
    const state = get();
    if (state.hasMarkedStart) return;
    try {
      let sessionId = state.sessionId;
      if (!sessionId) {
        const created = await createSession(buildCreateSessionArgs(releaseId, delivery));
        sessionId = created.sessionId;
        set({ sessionId, delivery });
      }
      await startSession({ sessionId });
      set({ hasMarkedStart: true });
    } catch (error) {
      console.error('Failed to mark session started:', error);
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
      resultCode: null,
      isGeneratingResult: false,
      hasRecordedSubmission: false,
      sessionId: null,
      delivery: null,
      hasMarkedStart: false,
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

function buildCreateSessionArgs(
  releaseId: Id<'quizReleases'>,
  delivery: 'hosted' | 'embed'
): {
  releaseId: Id<'quizReleases'>;
  source: 'hosted' | 'embed';
  utm?: undefined;
  referrer?: string;
  embedHost?: string;
  userAgent?: string;
} {
  return {
    releaseId,
    source: delivery,
    utm: undefined,
    referrer: document.referrer || undefined,
    embedHost: window.self === window.top ? undefined : window.location.host,
    userAgent: navigator.userAgent,
  } as const;
}
