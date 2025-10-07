import {
  RESULT_PROMPT_MAX_LENGTH,
  createDefaultResultsDraft,
  DEFAULT_RESULTS_PROMPT,
  DEFAULT_RESULTS_KNOBS,
} from '@aery/types';
import type { ResultsKnobs } from '@aery/types';
import { mutateDraft } from '@/feature/quizzes/editor/hooks/quiz-draft-shared';
import type {
  SliceSet,
  SliceStoreBase,
} from '@/feature/quizzes/editor/hooks/quiz-draft-shared';

export type ResultsSliceActions = {
  setResultsPrompt: (prompt: string) => void;
  resetResultsPrompt: () => void;
  setResultsKnob: <K extends keyof ResultsKnobs>(
    key: K,
    value: ResultsKnobs[K]
  ) => void;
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
  setResultsKnob: (key, value) => {
    mutateDraft(set, (_state, draft) => {
      const base = draft.results ?? createDefaultResultsDraft();
      const knobs = {
        ...(base.knobs ?? DEFAULT_RESULTS_KNOBS),
        [key]: value,
      } as ResultsKnobs;
      draft.results = {
        ...base,
        knobs,
      };
    });
  },
});
