import type { QuizDraftPayload } from '@aery/types';
import { DEFAULT_QUIZ_THEME } from '@aery/types';

export function createDefaultDraft(): QuizDraftPayload {
  const draft = {
    Q: [],
    L: { quizType: 'product-plan-matcher' },
    C: {
      theme: DEFAULT_QUIZ_THEME,
    },
  } satisfies QuizDraftPayload;
  return draft;
}
