/**
 * Orchestrates the onboarding loading flow as a state machine:
 *
 * idle → researching → launching-quiz → generating-quiz → marking-complete → complete
 *                                                                          ↓
 *                                                                        error
 *
 * The flow is sequential: research must complete before quiz creation starts.
 * All polling logic is delegated to separate hooks in use-job-status.ts
 */

import { api } from '@aery/backend/_generated/api';
import type { Id } from '@aery/backend/_generated/dataModel';
import { useMutation } from 'convex/react';
import { useEffect, useReducer, useRef } from 'react';
import {
  ONBOARDING_LOADING_STATE_KEY,
  type OnboardingLoadingStatePayload,
} from '@/feature/onboarding/components/onboarding-chat';
import {
  type TaskDisplayState,
  useQuizCreationStatus,
  useResearchJobStatus,
} from './use-job-status';

type UseOnboardingLoadingOptions = {
  payload: OnboardingLoadingStatePayload | null;
  activeBusinessProfileId: Id<'businessProfiles'> | null;
};

// ============================================================================
// STATE MACHINE
// ============================================================================

type OnboardingState =
  | { phase: 'idle' }
  | { phase: 'researching' }
  | { phase: 'launching-quiz' }
  | { phase: 'generating-quiz'; quizId: Id<'quizzes'> }
  | { phase: 'marking-complete'; quizId: Id<'quizzes'> }
  | { phase: 'complete'; quizId: Id<'quizzes'>; dialogVisible: boolean }
  | { phase: 'error'; error: string; quizId: Id<'quizzes'> | null };

type OnboardingAction =
  | { type: 'RESET' }
  | { type: 'RESEARCH_COMPLETE' }
  | { type: 'QUIZ_LAUNCHED'; quizId: Id<'quizzes'> }
  | { type: 'QUIZ_LAUNCH_FAILED'; error: string }
  | { type: 'QUIZ_COMPLETE' }
  | { type: 'COMPLETION_MARKED' }
  | { type: 'COMPLETION_FAILED'; error: string }
  | { type: 'SHOW_DIALOG' }
  | { type: 'HIDE_DIALOG' };

function onboardingReducer(
  state: OnboardingState,
  action: OnboardingAction
): OnboardingState {
  switch (action.type) {
    case 'RESET':
      return { phase: 'idle' };

    case 'RESEARCH_COMPLETE':
      if (state.phase === 'researching' || state.phase === 'idle') {
        return { phase: 'launching-quiz' };
      }
      return state;

    case 'QUIZ_LAUNCHED':
      if (state.phase === 'launching-quiz') {
        return { phase: 'generating-quiz', quizId: action.quizId };
      }
      return state;

    case 'QUIZ_LAUNCH_FAILED':
      return { phase: 'error', error: action.error, quizId: null };

    case 'QUIZ_COMPLETE':
      if (state.phase === 'generating-quiz') {
        return { phase: 'marking-complete', quizId: state.quizId };
      }
      return state;

    case 'COMPLETION_MARKED':
      if (state.phase === 'marking-complete') {
        return { phase: 'complete', quizId: state.quizId, dialogVisible: true };
      }
      return state;

    case 'COMPLETION_FAILED':
      if (state.phase === 'marking-complete') {
        // Allow retry by going back to marking-complete
        return {
          phase: 'error',
          error: action.error,
          quizId: state.quizId,
        };
      }
      return state;

    case 'SHOW_DIALOG':
      if (state.phase === 'complete') {
        return { ...state, dialogVisible: true };
      }
      return state;

    case 'HIDE_DIALOG':
      if (state.phase === 'complete') {
        return { ...state, dialogVisible: false };
      }
      return state;

    default:
      return state;
  }
}

export function useOnboardingLoading({
  payload,
  activeBusinessProfileId,
}: UseOnboardingLoadingOptions) {
  // ============================================================================
  // STATE MACHINE REDUCER
  // ============================================================================
  const researchJobId = payload?.researchJobId ?? null;
  const initialPhase = researchJobId ? 'researching' : 'launching-quiz';
  const [state, dispatch] = useReducer(onboardingReducer, {
    phase: initialPhase,
  });

  const isMountedRef = useRef(true);

  const startOnboardingQuiz = useMutation(
    api.onboarding.mutations.startOnboardingQuiz
  );
  const markOnboardingComplete = useMutation(
    api.users.mutations.completeOnboarding
  );

  // ============================================================================
  // LIFECYCLE: Track component unmount
  // ============================================================================
  useEffect(() => {
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  // ============================================================================
  // STEP 1: Poll research job status and transition when complete
  // ============================================================================
  const researchJobDisplayState = useResearchJobStatus(researchJobId);

  useEffect(() => {
    if (!payload) return;
    if (
      (state.phase === 'researching' || state.phase === 'idle') &&
      researchJobDisplayState === 'complete'
    ) {
      dispatch({ type: 'RESEARCH_COMPLETE' });
    }
  }, [payload, state.phase, researchJobDisplayState]);

  // ============================================================================
  // STEP 2: Launch quiz creation mutation when in launching-quiz phase
  // ============================================================================
  useEffect(() => {
    if (state.phase !== 'launching-quiz') return;
    if (!payload || !activeBusinessProfileId) return;

    let cancelled = false;

    const launch = async () => {
      try {
        const result = await startOnboardingQuiz({
          businessProfileId: activeBusinessProfileId,
          specialRequests: payload.specialRequests,
        });
        if (cancelled) return;
        const { quizId } = result;
        dispatch({ type: 'QUIZ_LAUNCHED', quizId });
      } catch (error) {
        console.error('startOnboardingQuiz failed', error);
        if (cancelled) return;
        const message =
          error instanceof Error
            ? error.message
            : String(error ?? 'Unknown error');
        dispatch({ type: 'QUIZ_LAUNCH_FAILED', error: message });
      }
    };

    void launch();

    return () => {
      cancelled = true;
    };
  }, [state.phase, payload, activeBusinessProfileId, startOnboardingQuiz]);

  // ============================================================================
  // STEP 3: Poll quiz creation status and transition when complete
  // ============================================================================
  const quizId =
    state.phase === 'generating-quiz' ||
    state.phase === 'marking-complete' ||
    state.phase === 'complete'
      ? state.quizId
      : null;
  const quizDisplayState = useQuizCreationStatus(quizId);

  useEffect(() => {
    if (state.phase === 'generating-quiz' && quizDisplayState === 'complete') {
      dispatch({ type: 'QUIZ_COMPLETE' });
    }
  }, [state.phase, quizDisplayState]);

  // ============================================================================
  // STEP 4: Mark onboarding complete when in marking-complete phase
  // ============================================================================
  const markingCompleteQuizId =
    state.phase === 'marking-complete' ? state.quizId : null;

  useEffect(() => {
    if (state.phase !== 'marking-complete' || !markingCompleteQuizId) return;

    let cancelled = false;

    const complete = async () => {
      try {
        await markOnboardingComplete({ quizId: markingCompleteQuizId });
        if (cancelled) return;
        dispatch({ type: 'COMPLETION_MARKED' });
        try {
          sessionStorage.removeItem(ONBOARDING_LOADING_STATE_KEY);
        } catch {
          // ignore storage errors
        }
      } catch (error) {
        console.error('completeOnboarding failed', error);
        if (cancelled) return;
        const message =
          error instanceof Error
            ? error.message
            : String(error ?? 'Unknown error');
        dispatch({ type: 'COMPLETION_FAILED', error: message });
      }
    };

    void complete();

    return () => {
      cancelled = true;
    };
  }, [state.phase, markingCompleteQuizId, markOnboardingComplete]);

  // ============================================================================
  // COMPUTED VALUES - Map state machine to display props
  // ============================================================================

  // Compute research display state
  const researchDisplayState: TaskDisplayState = !payload
    ? 'idle'
    : state.phase === 'idle' || state.phase === 'researching'
      ? researchJobDisplayState
      : 'complete';

  // Compute quiz display state
  const computedQuizDisplayState: TaskDisplayState =
    state.phase === 'idle' ||
    state.phase === 'researching' ||
    state.phase === 'launching-quiz'
      ? 'idle'
      : state.phase === 'generating-quiz'
        ? quizDisplayState
        : 'complete';

  const hasError = state.phase === 'error';

  const completionVisible =
    state.phase === 'complete' ? state.dialogVisible : false;

  const returnQuizId =
    state.phase === 'generating-quiz' ||
    state.phase === 'marking-complete' ||
    state.phase === 'complete' ||
    (state.phase === 'error' && state.quizId)
      ? state.quizId
      : null;

  const setCompletionVisible = (visible: boolean) => {
    dispatch({ type: visible ? 'SHOW_DIALOG' : 'HIDE_DIALOG' });
  };

  return {
    researchDisplayState,
    quizDisplayState: computedQuizDisplayState,
    quizId: returnQuizId,
    completionVisible,
    setCompletionVisible,
    hasError,
  } as const;
}
