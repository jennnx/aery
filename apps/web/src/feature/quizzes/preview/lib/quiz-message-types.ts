import type { QuestionDraft } from '@aery/types';

export type QuizMessage = {
  id: string;
  role: 'assistant' | 'user';
  content: React.ReactNode;
};

export type QuestionHistoryEntry = QuizMessage & {
  role: 'assistant';
  question: QuestionDraft;
};
