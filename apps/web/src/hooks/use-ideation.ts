import { useMemo } from 'react';
import type { QuizType } from '@aery/types';
import { useQuery } from 'convex/react';
import { api } from '@aery/backend/_generated/api';
import type { Id } from '@aery/backend/_generated/dataModel';

const DEFAULT_QUIZ_TYPE: QuizType = 'assessment-benchmark';

export type IdeationConcept = {
  slot: 'best' | 'runner_up' | 'creative';
  title: string;
  description: string;
  quizType: QuizType;
  supportingStat: { text: string; source: string };
};

export type IdeationStatus = {
  ideationId?: Id<'quizIdeations'>;
  state: 'idle' | 'running' | 'success' | 'error';
  step: 'routing' | 'ideating' | null;
  concepts: ReadonlyArray<IdeationConcept>;
};

export function useIdeation(
  businessProfileId?: Id<'businessProfiles'>,
  ideationId?: Id<'quizIdeations'>
) {
  const data = useQuery(api.quizIdeas.queries.getIdeationStatus, {
    businessProfileId: businessProfileId ?? null,
    ideationId: ideationId ?? null,
  });

  const status: IdeationStatus = useMemo(() => {
    if (!data) {
      return { state: 'idle', step: null, concepts: [] };
    }
    const concepts = (
      (data.result?.concepts ?? []) as Array<Partial<IdeationConcept>>
    ).map(c => ({
      slot: c.slot as IdeationConcept['slot'],
      title: c.title ?? '',
      description: c.description ?? '',
      quizType: c.quizType ?? DEFAULT_QUIZ_TYPE,
      supportingStat: {
        text: c.supportingStat?.text ?? '',
        source: c.supportingStat?.source ?? '',
      },
    }));
    return {
      ideationId: data?.ideationId,
      state: data.state,
      step: data.step,
      concepts,
    };
  }, [data]);

  const isPolling = status.state === 'running';
  const isFinished = status.state === 'success';
  const isError = status.state === 'error';

  const progressPercent = useMemo(() => {
    if (!isPolling) return 0;
    if (status.step === 'routing') return 40;
    if (status.step === 'ideating') return 85;
    return 10;
  }, [isPolling, status.step]);

  return { status, isPolling, isFinished, isError, progressPercent } as const;
}
