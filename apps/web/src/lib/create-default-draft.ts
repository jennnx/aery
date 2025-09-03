import type { QuizDraftPayload, QuizType } from '@aery/types';

export function createDefaultDraft(opts: {
  quizType: QuizType;
}): QuizDraftPayload {
  const draft = {
    Q: [],
    L: { quizType: opts.quizType },
    C: {},
  } satisfies QuizDraftPayload;
  return draft;
}
