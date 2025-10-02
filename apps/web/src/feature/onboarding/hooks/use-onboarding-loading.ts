import { useEffect, useMemo, useRef, useState } from 'react';
import { useMutation, useQuery } from 'convex/react';
import { api } from '@aery/backend/_generated/api';
import type { Id } from '@aery/backend/_generated/dataModel';
import {
  ONBOARDING_LOADING_STATE_KEY,
  type OnboardingLoadingStatePayload,
} from '@/feature/onboarding/components/onboarding-chat';

export type TaskStatus =
  | 'idle'
  | 'pending'
  | 'inProgress'
  | 'success'
  | 'failed';

type ResearchStatusResponse = {
  state:
    | 'pending'
    | 'inProgress'
    | 'success'
    | 'failed'
    | 'canceled'
    | 'unknown';
  completedAt: number | null;
};

type QuizStatusResponse = {
  state: 'idle' | 'pending' | 'inProgress' | 'success' | 'failed' | 'canceled';
  jobId: Id<'_scheduled_functions'> | null;
};

type UseOnboardingLoadingOptions = {
  payload: OnboardingLoadingStatePayload | null;
  activeBusinessProfileId: Id<'businessProfiles'> | null;
};

const mapResearchState = (
  response: ResearchStatusResponse | undefined,
  hasJob: boolean
): TaskStatus => {
  if (!hasJob) return 'success';
  if (!response) return 'pending';
  switch (response.state) {
    case 'pending':
      return 'pending';
    case 'inProgress':
      return 'inProgress';
    case 'success':
      return 'success';
    default:
      return 'failed';
  }
};

const mapQuizState = (response: QuizStatusResponse | undefined): TaskStatus => {
  if (!response) return 'inProgress';
  switch (response.state) {
    case 'idle':
    case 'pending':
      return 'pending';
    case 'inProgress':
      return 'inProgress';
    case 'success':
      return 'success';
    case 'failed':
    case 'canceled':
    default:
      return 'failed';
  }
};

export function useOnboardingLoading({
  payload,
  activeBusinessProfileId,
}: UseOnboardingLoadingOptions) {
  const researchJobId = payload?.researchJobId ?? null;
  const confirmKey = payload?.confirmToolCallId ?? null;
  const hasPayload = Boolean(payload);
  const [researchStatus, setResearchStatus] = useState<TaskStatus>(
    researchJobId ? 'pending' : payload ? 'success' : 'idle'
  );
  const [quizStatus, setQuizStatus] = useState<TaskStatus>('idle');
  const [quizId, setQuizId] = useState<Id<'quizzes'> | null>(null);
  const [completionVisible, setCompletionVisible] = useState(false);
  const [onboardingMarked, setOnboardingMarked] = useState(false);

  const hasLaunchRef = useRef(false);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    // Reset local state when a different confirmation payload arrives.
    hasLaunchRef.current = false;
    setQuizId(null);
    setQuizStatus('idle');
    setCompletionVisible(false);
    setOnboardingMarked(false);
    setResearchStatus(
      researchJobId ? 'pending' : hasPayload ? 'success' : 'idle'
    );
  }, [confirmKey, researchJobId, hasPayload]);

  const researchQueryRaw = useQuery(
    api.onboarding.queries.getProfilingJobStatus,
    researchJobId ? { jobId: researchJobId } : 'skip'
  ) as ResearchStatusResponse | undefined;
  const researchQuery = researchJobId ? researchQueryRaw : undefined;

  useEffect(() => {
    if (!payload) {
      setResearchStatus('idle');
      return;
    }
    if (!researchJobId) {
      setResearchStatus(prev => (prev === 'success' ? prev : 'success'));
      return;
    }
    const mapped = mapResearchState(researchQuery, true);
    setResearchStatus(prev => (prev === mapped ? prev : mapped));
  }, [payload, researchJobId, researchQuery]);

  const startOnboardingQuiz = useMutation(
    api.onboarding.mutations.startOnboardingQuiz
  );
  const markOnboardingComplete = useMutation(
    api.users.mutations.completeOnboarding
  );

  useEffect(() => {
    if (!payload || !activeBusinessProfileId) return;
    if (researchStatus !== 'success') return;
    if (hasLaunchRef.current) return;

    hasLaunchRef.current = true;
    setQuizStatus('pending');

    void startOnboardingQuiz({
      businessProfileId: activeBusinessProfileId,
      specialRequests: payload.specialRequestRecap ?? null,
    })
      .then(result => {
        if (!isMountedRef.current) return;
        const { quizId: nextQuizId } = result as {
          quizId: Id<'quizzes'>;
          jobId: Id<'_scheduled_functions'>;
        };
        setQuizId(nextQuizId);
        setQuizStatus('inProgress');
      })
      .catch(error => {
        console.error('startOnboardingQuiz failed', error);
        if (!isMountedRef.current) return;
        setQuizStatus('failed');
        hasLaunchRef.current = false;
      });
  }, [activeBusinessProfileId, payload, researchStatus, startOnboardingQuiz]);

  const quizStatusQueryRaw = useQuery(
    api.quizzes.queries.getQuizCreationStatus,
    quizId ? { quizId } : 'skip'
  ) as QuizStatusResponse | undefined;
  const quizStatusQuery = quizId ? quizStatusQueryRaw : undefined;

  useEffect(() => {
    if (!quizId) return;
    const mapped = mapQuizState(quizStatusQuery);
    setQuizStatus(prev => (prev === mapped ? prev : mapped));
  }, [quizId, quizStatusQuery]);

  const bothComplete = useMemo(
    () => researchStatus === 'success' && quizStatus === 'success' && !!quizId,
    [researchStatus, quizStatus, quizId]
  );

  useEffect(() => {
    if (!bothComplete) return;
    const timeout = window.setTimeout(() => {
      if (!isMountedRef.current) return;
      setCompletionVisible(true);
    }, 1000);
    return () => window.clearTimeout(timeout);
  }, [bothComplete]);

  useEffect(() => {
    if (!completionVisible || onboardingMarked || !quizId) return;

    void markOnboardingComplete({ quizId })
      .catch(error => {
        console.error('completeOnboarding failed', error);
      })
      .finally(() => {
        if (!isMountedRef.current) return;
        setOnboardingMarked(true);
        try {
          sessionStorage.removeItem(ONBOARDING_LOADING_STATE_KEY);
        } catch {
          // ignore storage errors
        }
      });
  }, [completionVisible, markOnboardingComplete, onboardingMarked, quizId]);

  const hasError = researchStatus === 'failed' || quizStatus === 'failed';

  return {
    researchStatus,
    quizStatus,
    quizId,
    completionVisible,
    setCompletionVisible,
    hasError,
  } as const;
}
