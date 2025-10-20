import {
  createDefaultResultsDraft,
  DEFAULT_RESULTS_PROMPT,
  RESULT_PROMPT_MAX_LENGTH,
} from '@aery/types';
import type { SliceSet, SliceStoreBase } from '@/feature/quizzes/editor/hooks/quiz-draft-shared';
import { mutateDraft } from '@/feature/quizzes/editor/hooks/quiz-draft-shared';

export type ResultsSliceActions = {
  setResultsPrompt: (prompt: string) => void;
  resetResultsPrompt: () => void;
  setResultsSummary: (summary: string, hash: string) => void;
};

const normalizePrompt = (value: string): string => {
  if (typeof value !== 'string') return DEFAULT_RESULTS_PROMPT;
  const coerced = value.replace(/\r\n/g, '\n');
  if (coerced.length <= RESULT_PROMPT_MAX_LENGTH) return coerced;
  return coerced.slice(0, RESULT_PROMPT_MAX_LENGTH);
};

export const createResultsSlice = <TState extends SliceStoreBase>(
  set: SliceSet<TState>
): ResultsSliceActions => ({
  setResultsPrompt: prompt => {
    mutateDraft(set, (_state, draft) => {
      const base = draft.results ?? createDefaultResultsDraft();
      const normalized = normalizePrompt(prompt);
      draft.results = {
        ...base,
        prompt: normalized,
      };
    });
  },
  resetResultsPrompt: () => {
    mutateDraft(set, (_state, draft) => {
      draft.results = createDefaultResultsDraft();
    });
  },
  setResultsSummary: (summary, hash) => {
    mutateDraft(set, (_state, draft) => {
      const base = draft.results ?? createDefaultResultsDraft();
      draft.results = {
        ...base,
        summary,
        hashForSummary: hash,
      };
    });
  },
});
