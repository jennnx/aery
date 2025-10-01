import type { QuizDraftPayload } from '@aery/types';
import { DEFAULT_QUIZ_THEME } from '@aery/types';

export function createDefaultDraft(): QuizDraftPayload {
  const draft = {
    Q: [],
    C: {
      theme: DEFAULT_QUIZ_THEME,
    },
    results: undefined,
  } satisfies QuizDraftPayload;
  return draft;
}
