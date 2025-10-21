import type { LeadScoringConfig, QuizDraftPayload } from '@aery/types';
import type { SliceSet, SliceStoreBase } from '@/feature/quizzes/editor/hooks/quiz-draft-shared';
import { mutateDraft } from '@/feature/quizzes/editor/hooks/quiz-draft-shared';

export type LeadsSliceActions = {
  setLeadScoringMode: (mode: 'smart' | 'custom') => void;
  setLeadScoringPrompt: (prompt: string) => void;
};

export const createLeadsSlice = <TState extends SliceStoreBase>(
  set: SliceSet<TState>
): LeadsSliceActions => {
  const updateLeadScoring = (config: LeadScoringConfig): void => {
    mutateDraft(set, (_, draft) => {
      draft.C = {
        ...(draft.C ?? {}),
        leads: {
          scoring: config,
        },
      } satisfies QuizDraftPayload['C'];
    });
  };

  return {
    setLeadScoringMode: mode => {
      const config: LeadScoringConfig =
        mode === 'smart' ? { mode: 'smart' } : { mode: 'custom', prompt: '' };
      updateLeadScoring(config);
    },
    setLeadScoringPrompt: prompt => {
      mutateDraft(set, (state, draft) => {
        const current = state.draft?.C?.leads?.scoring;
        // Guard: prevent prompt updates when in smart mode (prevents invalid state)
        if (current?.mode !== 'custom') {
          return;
        }
        draft.C = {
          ...(draft.C ?? {}),
          leads: {
            scoring: { mode: 'custom', prompt },
          },
        } satisfies QuizDraftPayload['C'];
      });
    },
  };
};
