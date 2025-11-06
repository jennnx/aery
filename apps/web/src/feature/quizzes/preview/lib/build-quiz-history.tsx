import { QuestionImages } from '@aery/quiz-ui/components/question-images';
import type { Answer, QuestionDraft, QuestionRelease } from '@aery/types';
import { formatAnswerForHistory } from './format-answer-history';
import type { QuizMessage } from './quiz-message-types';

export function buildQuestionHistoryEntry(question: QuestionDraft | QuestionRelease): QuizMessage {
  return {
    id: `assistant-${question.id}`,
    role: 'assistant',
    content: (
      <div className="space-y-4">
        {/* Question text */}
        <div className="space-y-1">
          <p className="text-foreground rounded-none text-[0.95rem] leading-relaxed font-semibold">
            {question.prompt}
          </p>
          {question.hintText ? (
            <p className="text-foreground/70 text-sm leading-relaxed">{question.hintText}</p>
          ) : null}
        </div>

        {/* Question images */}
        <QuestionImages images={question.images} />
      </div>
    ),
  };
}

export function buildQuizHistory(
  questions: Array<QuestionDraft | QuestionRelease>,
  answers: Array<Answer | null | undefined>,
  currentIndex: number
): Array<QuizMessage> {
  const items: Array<QuizMessage> = [];
  for (let i = 0; i < currentIndex; i += 1) {
    const answeredQuestion = questions[i];
    if (!answeredQuestion) continue;
    items.push(buildQuestionHistoryEntry(answeredQuestion));
    const answerValue = answers[i];
    const recordedAnswer = answerValue !== undefined ? answerValue : null;
    items.push({
      id: `user-${answeredQuestion.id}`,
      role: 'user',
      content: formatAnswerForHistory(answeredQuestion, recordedAnswer),
    });
  }
  return items;
}
