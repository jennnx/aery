import { AssistantMessage } from '@aery/quiz-ui/components/message';
import { QuestionComposer } from '@aery/quiz-ui/components/question-composer';
import { QuestionImages } from '@aery/quiz-ui/components/question-images';
import {
  Quiz,
  QuizAeryBadge,
  QuizContent,
  QuizFooter,
  QuizMessages,
  QuizProgress,
} from '@aery/quiz-ui/components/quiz-layout';
import { buildQuestionRenderModel } from '@aery/quiz-ui/models/question-render-model';
import type { QuestionDraft } from '@aery/types';
import { DEFAULT_QUIZ_THEME, isQuestionSkippable } from '@aery/types';
import { cn } from '@aery/ui/lib/utils';
import * as React from 'react';
import { useQuizDraftStore } from '@/feature/quizzes/editor/hooks/use-quiz-draft-store';
import { useStorageUrl } from '@/hooks/use-storage-url';

type BuildPreviewProps = {
  question: QuestionDraft;
  index?: number;
  total?: number;
};

export function BuildPreview({ question, index, total }: BuildPreviewProps) {
  const theme = useQuizDraftStore(s => s.draft?.C.theme ?? DEFAULT_QUIZ_THEME);
  const assistantLogo = useQuizDraftStore(s => s.draft?.C.assistantLogo);
  const assistantLogoStorageId = useQuizDraftStore(s =>
    s.draft?.C.assistantLogo?.type === 'image' ? s.draft?.C.assistantLogo.imageStorageId : undefined
  );
  const businessLogo = useQuizDraftStore(s => s.draft?.C.businessLogo);
  const showProgress = useQuizDraftStore(s => s.draft?.C.showProgress ?? true);
  const displayAeryLogo = useQuizDraftStore(s => s.draft?.C.displayAeryLogo ?? true);
  const totalQuestions = useQuizDraftStore(s => s.draft?.Q.length ?? 1);
  // Only get image URL when type is 'image' to prevent interference with other types
  const assistantLogoImageUrl = useStorageUrl(
    assistantLogo?.type === 'image' ? assistantLogoStorageId : undefined
  );
  const businessLogoImageUrl = useStorageUrl(
    businessLogo?.enabled && businessLogo?.imageStorageId ? businessLogo.imageStorageId : null
  );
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

  return (
    <Quiz theme={theme} contentClassName="h-full w-full">
      <QuizContent className="max-w-none w-full pt-8">
        {/* Business logo inline (build preview renders logo inside content) */}
        {businessLogoImageUrl && (
          <div
            className={cn(
              'flex w-full pb-2 bg-transparent',
              businessLogo?.placement === 'top-right' ? 'justify-end' : 'justify-start'
            )}
          >
            <img
              src={businessLogoImageUrl}
              alt="Business logo"
              className="h-7 w-auto bg-transparent"
              loading="lazy"
            />
          </div>
        )}

        {/* Progress bar */}
        {showProgress && (
          <QuizProgress current={(index ?? 0) + 1} total={total ?? totalQuestions} />
        )}

        {/* Messages */}
        <QuizMessages>
          <AssistantMessage
            messageClassName="!px-0 !py-0 w-full"
            message={
              <div className="space-y-4">
                <div className="space-y-1">
                  <p className="text-foreground text-[0.95rem] font-semibold leading-relaxed">
                    {question.prompt}
                  </p>
                  {question.hintText ? (
                    <p className="text-foreground/70 text-sm leading-relaxed">
                      {question.hintText}
                    </p>
                  ) : null}
                </div>
                <QuestionImages images={question.images} />
              </div>
            }
            assistantLogoSrc={assistantLogoImageUrl ?? undefined}
            assistantLogoConfig={assistantLogo}
          />
        </QuizMessages>

        {/* Composer */}
        <QuestionComposer model={model} inputValue={inputRaw} onInputChange={setInputRaw} />
      </QuizContent>

      {/* Footer with Aery badge */}
      {displayAeryLogo && (
        <QuizFooter>
          <QuizAeryBadge />
        </QuizFooter>
      )}
    </Quiz>
  );
}
