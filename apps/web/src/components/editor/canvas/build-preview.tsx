import * as React from 'react';
import type { Question } from '@aery/types';
import { isQuestionSkippable } from '@aery/types';
import { QuizRenderer } from '@aery/quiz-ui/components/quiz-renderer';
import { DEFAULT_QUIZ_THEME } from '@aery/types';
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
    <QuizRenderer
      theme={theme}
      logoUrl={currentLogoUrl ?? undefined}
      composer={{
        model,
        inputValue: inputRaw,
        onInputChange: setInputRaw,
      }}
      surfaceProps={{ className: 'h-full w-full' }}
    />
  );
}
