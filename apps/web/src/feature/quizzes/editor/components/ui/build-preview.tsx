import * as React from 'react';
import type { Question } from '@aery/types';
import { isQuestionSkippable } from '@aery/types';
import {
  QuizRenderer,
  type QuizChatMessage,
} from '@aery/quiz-ui/components/quiz-renderer';
import { QuestionImages } from '@aery/quiz-ui/components/question-images';
import { DEFAULT_QUIZ_THEME } from '@aery/types';
import { buildQuestionRenderModel } from '@aery/quiz-ui/models/question-render-model';
import { useQuizDraftStore } from '@/feature/quizzes/editor/hooks/use-quiz-draft-store';
import { useStorageUrl } from '@/hooks/use-storage-url';

type BuildPreviewProps = {
  question: Question;
  index?: number;
  total?: number;
};

export function BuildPreview({ question, index, total }: BuildPreviewProps) {
  const theme = useQuizDraftStore(s => s.draft?.C.theme ?? DEFAULT_QUIZ_THEME);
  const currentStorageId = useQuizDraftStore(s => s.draft?.C.logoStorageId);
  const showProgress = useQuizDraftStore(s => s.draft?.C.showProgress ?? true);
  const displayAeryLogo = useQuizDraftStore(
    s => s.draft?.C.displayAeryLogo ?? true
  );
  const totalQuestions = useQuizDraftStore(s => s.draft?.Q.length ?? 1);
  const currentLogoUrl = useStorageUrl(currentStorageId);
  const model = React.useMemo(
    () =>
      buildQuestionRenderModel({
        question,
        answer: null,
        allowSkip: isQuestionSkippable(question),
        disabled: false,
        preview: true,
      }),
    [question]
  );
  const [inputRaw, setInputRaw] = React.useState<string>('');

  const messages = React.useMemo<Array<QuizChatMessage>>(
    () => [
      {
        id: `assistant-${question.id}`,
        role: 'assistant',
        content: (
          <div className="space-y-4">
            {/* Question text */}
            <div className="space-y-1">
              <p className="text-foreground text-[0.95rem] leading-relaxed font-semibold">
                {question.prompt}
              </p>
              {question.hintText ? (
                <p className="text-foreground/70 text-sm leading-relaxed">
                  {question.hintText}
                </p>
              ) : null}
            </div>

            {/* Question images */}
            <QuestionImages images={question.images} />
          </div>
        ),
      },
    ],
    [question]
  );

  return (
    <QuizRenderer
      theme={theme}
      logoUrl={currentLogoUrl ?? undefined}
      messages={messages}
      progress={{
        currentIndex: index ?? 0,
        total: total ?? totalQuestions,
        visible: showProgress,
      }}
      composer={{
        model,
        inputValue: inputRaw,
        onInputChange: setInputRaw,
      }}
      surfaceProps={{ className: 'h-full w-full' }}
      displayAeryLogo={displayAeryLogo}
    />
  );
}
