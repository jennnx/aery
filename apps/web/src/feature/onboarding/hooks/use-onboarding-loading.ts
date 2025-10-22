/**
 * Orchestrates the onboarding loading flow as a state machine:
 *
 * idle → researching → ideating-quiz → generating-quiz → marking-complete → complete
 *                                                                          ↓
 *                                                                        error
 *
 * The flow is sequential: research must complete before ideation, ideation before quiz generation.
 * All polling logic is delegated to separate hooks in use-job-status.ts
 */

import { api } from '@aery/backend/_generated/api';
import type { Id } from '@aery/backend/_generated/dataModel';
import { useAction, useMutation, useQuery } from 'convex/react';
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
  testMode?: boolean;
};

// ============================================================================
// STATE MACHINE
// ============================================================================

type OnboardingState =
  | { phase: 'loading' }
  | { phase: 'idle' }
  | { phase: 'researching' }
  | { phase: 'ideating-quiz' }
  | { phase: 'generating-quiz'; quizId: Id<'quizzes'> }
  | { phase: 'marking-complete'; quizId: Id<'quizzes'> }
  | { phase: 'complete'; quizId: Id<'quizzes'>; dialogVisible: boolean }
  | { phase: 'error'; error: string; quizId: Id<'quizzes'> | null };

type OnboardingAction =
  | { type: 'RESET' }
  | { type: 'RESUME_QUIZ'; quizId: Id<'quizzes'> }
  | { type: 'INIT_FRESH'; researchJobId: Id<'_scheduled_functions'> | null }
  | { type: 'RESEARCH_COMPLETE' }
  | { type: 'METADATA_COMPLETE'; quizId: Id<'quizzes'> }
  | { type: 'METADATA_FAILED'; error: string }
  | { type: 'QUIZ_COMPLETE' }
  | { type: 'COMPLETION_MARKED' }
  | { type: 'COMPLETION_FAILED'; error: string }
  | { type: 'SHOW_DIALOG' }
  | { type: 'HIDE_DIALOG' };

function onboardingReducer(state: OnboardingState, action: OnboardingAction): OnboardingState {
  switch (action.type) {
    case 'RESET':
      return { phase: 'idle' };

    case 'RESUME_QUIZ':
      if (state.phase === 'loading') {
        return { phase: 'generating-quiz', quizId: action.quizId };
      }
      return state;

    case 'INIT_FRESH':
      if (state.phase === 'loading') {
        if (action.researchJobId) {
          return { phase: 'researching' };
        }
        return { phase: 'ideating-quiz' };
      }
      return state;

    case 'RESEARCH_COMPLETE':
      if (state.phase === 'researching' || state.phase === 'idle') {
        return { phase: 'ideating-quiz' };
      }
      return state;

    case 'METADATA_COMPLETE':
      if (state.phase === 'ideating-quiz') {
        return { phase: 'generating-quiz', quizId: action.quizId };
      }
      return state;

    case 'METADATA_FAILED':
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
  testMode = false,
}: UseOnboardingLoadingOptions) {
  // ============================================================================
  // CHECK FOR IN-PROGRESS QUIZ (EDGE CASE RECOVERY)
  // ============================================================================
  const inProgressQuizId = useQuery(
    api.onboarding.queries.getInProgressOnboardingQuiz,
    activeBusinessProfileId ? { businessProfileId: activeBusinessProfileId } : 'skip'
  );

  // ============================================================================
  // STATE MACHINE REDUCER
  // ============================================================================
  const researchJobId = payload?.researchJobId ?? null;

  const [state, dispatch] = useReducer(onboardingReducer, { phase: 'loading' });

  const isMountedRef = useRef(true);

  const createOnboardingQuiz = useAction(api.onboarding.actions.createOnboardingQuiz);
  const markOnboardingComplete = useMutation(api.users.mutations.completeOnboarding);

  // ============================================================================
  // LIFECYCLE: Track component unmount
  // ============================================================================
  useEffect(
    () => () => {
      isMountedRef.current = false;
    },
    []
  );

  // ============================================================================
  // STEP 0: Initialize state machine when query resolves
  // ============================================================================
  useEffect(() => {
    if (state.phase !== 'loading') return;
    if (inProgressQuizId === undefined) return; // Query still loading

    if (inProgressQuizId) {
      // Found an in-progress quiz, resume it
      dispatch({ type: 'RESUME_QUIZ', quizId: inProgressQuizId });
    } else {
      // No in-progress quiz, start fresh
      dispatch({ type: 'INIT_FRESH', researchJobId });
    }
  }, [state.phase, inProgressQuizId, researchJobId]);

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
  // STEP 2: Launch quiz creation action when in ideating-quiz phase
  // ============================================================================
  useEffect(() => {
    if (state.phase !== 'ideating-quiz') return;
    if (!(payload && activeBusinessProfileId)) return;

    let cancelled = false;

    const launch = async () => {
      try {
        const result = await createOnboardingQuiz({
          businessProfileId: activeBusinessProfileId,
          specialRequests: payload.specialRequests,
        });
        if (cancelled) return;
        const { quizId } = result;
        dispatch({ type: 'METADATA_COMPLETE', quizId });
      } catch (error) {
        console.error('createOnboardingQuiz failed', error);
        if (cancelled) return;
        const message = error instanceof Error ? error.message : String(error ?? 'Unknown error');
        dispatch({ type: 'METADATA_FAILED', error: message });
      }
    };

    void launch();

    return () => {
      cancelled = true;
    };
  }, [state.phase, payload, activeBusinessProfileId, createOnboardingQuiz]);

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
  const markingCompleteQuizId = state.phase === 'marking-complete' ? state.quizId : null;

  useEffect(() => {
    if (state.phase !== 'marking-complete' || !markingCompleteQuizId) return;

    let cancelled = false;

    const complete = async () => {
      try {
        // Skip marking user as onboarded in test mode
        if (!testMode) {
          await markOnboardingComplete({ quizId: markingCompleteQuizId });
        }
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
        const message = error instanceof Error ? error.message : String(error ?? 'Unknown error');
        dispatch({ type: 'COMPLETION_FAILED', error: message });
      }
    };

    void complete();

    return () => {
      cancelled = true;
    };
  }, [state.phase, markingCompleteQuizId, markOnboardingComplete, testMode]);

  // ============================================================================
  // COMPUTED VALUES - Map state machine to display props
  // ============================================================================

  // Compute research display state
  const researchDisplayState: TaskDisplayState = payload
    ? state.phase === 'loading' || state.phase === 'idle' || state.phase === 'researching'
      ? researchJobDisplayState
      : 'complete'
    : 'idle';

  // Compute metadata display state
  const metadataDisplayState: TaskDisplayState =
    state.phase === 'loading' || state.phase === 'idle' || state.phase === 'researching'
      ? 'idle'
      : state.phase === 'ideating-quiz'
        ? 'working'
        : 'complete';

  // Compute quiz display state
  const computedQuizDisplayState: TaskDisplayState =
    state.phase === 'loading' ||
    state.phase === 'idle' ||
    state.phase === 'researching' ||
    state.phase === 'ideating-quiz'
      ? 'idle'
      : state.phase === 'generating-quiz'
        ? quizDisplayState
        : 'complete';

  const hasError = state.phase === 'error';

  const completionVisible = state.phase === 'complete' ? state.dialogVisible : false;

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
    metadataDisplayState,
    quizDisplayState: computedQuizDisplayState,
    quizId: returnQuizId,
    completionVisible,
    setCompletionVisible,
    hasError,
  } as const;
}
