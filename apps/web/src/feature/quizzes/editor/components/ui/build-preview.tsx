import { BusinessLogoHeader } from '@aery/quiz-ui/components/business-logo-header';
import { QuestionCard } from '@aery/quiz-ui/components/question-card';
import { Quiz, QuizContent, QuizHeader, QuizProgress } from '@aery/quiz-ui/components/quiz-layout';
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
  const businessLogo = useQuizDraftStore(s => s.draft?.C.businessLogo);
  const showProgress = useQuizDraftStore(s => s.draft?.C.showProgress ?? true);
  const displayAeryLogo = useQuizDraftStore(s => s.draft?.C.displayAeryLogo ?? true);
  const totalQuestions = useQuizDraftStore(s => s.draft?.Q.length ?? 1);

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
    <Quiz theme={theme} contentClassName="h-full w-full text-[0.9rem] sm:text-[1rem]">
      {showProgress && (
        <div className="absolute top-0 left-0 z-20 w-full px-4 pt-2">
          <div className="mx-auto w-full max-w-3xl">
            <QuizProgress
              current={(index ?? 0) + 1}
              total={total ?? totalQuestions}
              className="bg-transparent"
            />
          </div>
        </div>
      )}

      {businessLogoImageUrl && (
        <QuizHeader className="absolute top-0 z-10 px-2 py-4 pointer-events-none w-full">
          <div className="pointer-events-auto">
            <BusinessLogoHeader
              logoUrl={businessLogoImageUrl}
              placement={businessLogo?.placement}
            />
          </div>
        </QuizHeader>
      )}

      <QuizContent className={cn('relative h-full flex flex-col', !businessLogoImageUrl && 'pt-0')}>
        <div className="flex-1 overflow-y-auto">
          <QuestionCard
            model={model}
            inputValue={inputRaw}
            onInputChange={setInputRaw}
            // Build preview often doesn't need full navigation wiring, or can mock it
            canBack={false}
            showAeryBadge={displayAeryLogo}
          />
        </div>
      </QuizContent>
    </Quiz>
  );
}
