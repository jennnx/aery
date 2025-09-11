import type { Question } from '@aery/types';
import { SingleQuestionEditor } from './editor-types/single-question-editor';
import { MultiQuestionEditor } from './editor-types/multi-question-editor';
import { LikertQuestionEditor } from './editor-types/likert-question-editor';
import { TextQuestionEditor } from './editor-types/text-question-editor';
import { NumberQuestionEditor } from './editor-types/number-question-editor';
import { BuildPreview } from './build-preview';
import { QuestionPrompt } from './question-prompt';
import { QuestionTypeSelector } from '@/components/editor/question-type-selector';

export function BuildCanvas({
  question,
  index,
}: {
  question: Question;
  index: number;
}) {
  const q = question;
  const isText = q.type === 'text';
  const isNumber = q.type === 'number';
  const isSingle = q.type === 'single';
  const isMulti = q.type === 'multi';
  const isLikert = q.type === 'likert';
  return (
    <div className="flex h-full w-full justify-between gap-4 md:gap-8 lg:gap-16">
      <div className="mx-auto h-full max-w-sm flex-1 overflow-auto md:max-w-xl xl:max-w-2xl">
        {/* Editor & Configuration */}
        <div className="h-full space-y-2">
          <div className="text-muted-foreground mb-2 text-xs font-medium tracking-wide">
            {`Question ${index + 1}`}
          </div>
          <QuestionPrompt question={q} />

          <div className="mb-4">
            <QuestionTypeSelector question={q} />
          </div>

          {isSingle && <SingleQuestionEditor question={q} />}
          {isLikert && <LikertQuestionEditor question={q} />}
          {isMulti && <MultiQuestionEditor question={q} />}
          {isText && <TextQuestionEditor question={q} />}
          {isNumber && <NumberQuestionEditor question={q} />}
        </div>
      </div>
      {/* Preview */}
      <div className="my-auto h-[90%] w-full max-w-[40%] flex-shrink-0 self-end rounded-xl border shadow">
        <BuildPreview question={q} />
      </div>
    </div>
  );
}
