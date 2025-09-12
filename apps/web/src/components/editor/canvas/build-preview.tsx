import * as React from 'react';
import type { Question } from '@aery/types';
import { isQuestionSkippable } from '@aery/types';
import { Badge } from '@aery/ui/components/badge';
import { QuestionComposer } from '@aery/quiz-ui/components/question-composer';
import { QuizSurface } from '@aery/quiz-ui/components/quiz-surface';
import { buildQuestionRenderModel } from '@aery/quiz-ui/models/question-render-model';

type BuildPreviewProps = {
  question: Question;
};

export function BuildPreview({ question }: BuildPreviewProps) {
  const model = React.useMemo(
    () =>
      buildQuestionRenderModel({
        question,
        answer: null,
        allowSkip: isQuestionSkippable(question),
        disabled: false,
      }),
    [question]
  );

  return (
    <div className="flex h-full w-full flex-col">
      <div className="flex flex-shrink-0 justify-end pt-4 pr-4">
        <Badge variant="secondary">Preview</Badge>
      </div>
      <QuizSurface
        className="flex h-full flex-1 rounded-xl px-4 py-8"
        content={<QuestionComposer model={model} />}
      />
    </div>
  );
}
