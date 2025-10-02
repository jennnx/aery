import { useMemo } from 'react';
import { useQuery } from 'convex/react';
import { api } from '@aery/backend/_generated/api';
import type { Id } from '@aery/backend/_generated/dataModel';

export type TaskDisplayState = 'idle' | 'working' | 'complete' | 'error';

function backendStateToDisplayState(
  state: string | undefined
): TaskDisplayState {
  if (!state) return 'working';
  if (state === 'success') return 'complete';
  if (state === 'pending' || state === 'inProgress') return 'working';
  return 'error';
}

export function useResearchJobStatus(jobId: Id<'_scheduled_functions'> | null) {
  const query = useQuery(
    api.onboarding.queries.getProfilingJobStatus,
    jobId ? { jobId } : 'skip'
  );

  const displayState = useMemo<TaskDisplayState>(() => {
    if (!jobId) return 'complete';
    return backendStateToDisplayState(query?.state);
  }, [jobId, query]);

  return displayState;
}

export function useQuizCreationStatus(quizId: Id<'quizzes'> | null) {
  const query = useQuery(
    api.quizzes.queries.getQuizCreationStatus,
    quizId ? { quizId } : 'skip'
  );

  const displayState = useMemo<TaskDisplayState>(() => {
    if (!quizId) return 'idle';
    return backendStateToDisplayState(query?.state);
  }, [quizId, query]);

  return displayState;
}
