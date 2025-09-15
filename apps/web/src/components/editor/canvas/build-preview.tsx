import * as React from 'react';
import type { Question } from '@aery/types';
import { isQuestionSkippable } from '@aery/types';
import { Badge } from '@aery/ui/components/badge';
import { QuizThemeProvider } from '@aery/quiz-ui/components/quiz-theme-provider';
import { DEFAULT_QUIZ_THEME } from '@aery/types';
import { QuestionComposer } from '@aery/quiz-ui/components/question-composer';
import { QuizSurface } from '@aery/quiz-ui/components/quiz-surface';
import { buildQuestionRenderModel } from '@aery/quiz-ui/models/question-render-model';
import { useQuizDraftStore } from '@/hooks/use-quiz-draft-store';
import { useStorageUrl } from '@/hooks/use-storage-url';

type BuildPreviewProps = {
  question: Question;
};

export function BuildPreview({ question }: BuildPreviewProps) {
  const theme = useQuizDraftStore(s => s.draft?.C.theme ?? DEFAULT_QUIZ_THEME);
  const currentStorageId = useQuizDraftStore(s => s.draft?.C.logoStorageId);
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

  return (
    <div className="relative flex h-full w-full flex-col">
      <div className="absolute top-4 right-4 z-10">
        <Badge variant="default">Preview</Badge>
      </div>
      <QuizThemeProvider theme={theme}>
        <QuizSurface
          className="flex h-full flex-1 rounded-xl px-4 py-8"
          content={
            <QuestionComposer
              model={model}
              logoUrl={currentLogoUrl ?? undefined}
              inputValue={inputRaw}
              onInputChange={setInputRaw}
            />
          }
        />
      </QuizThemeProvider>
    </div>
  );
}
