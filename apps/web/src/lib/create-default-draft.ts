import type { QuizDraftPayload } from '@aery/types';

export function createDefaultDraft(): QuizDraftPayload {
  const draft = {
    Q: [],
    L: { quizType: 'product-plan-matcher' },
    C: {},
  } satisfies QuizDraftPayload;
  return draft;
}
