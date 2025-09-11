import type { Question } from '@aery/types';
import { SingleQuestionEditor } from './editor-types/single-question-editor';
import { MultiQuestionEditor } from './editor-types/multi-question-editor';
import { LikertQuestionEditor } from './editor-types/likert-question-editor';
import { TextQuestionEditor } from './editor-types/text-question-editor';
import { NumberQuestionEditor } from './editor-types/number-question-editor';
import { BuildPreview } from './build-preview';
import { QuestionPrompt } from './question-prompt';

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
    <div className="flex h-full w-full gap-8 md:gap-16">
      {/* Editor & Configuration */}
      <div className="h-full flex-1 p-4">
        <div className="max-w-3xl">
          <div className="text-muted-foreground mb-2 text-xs font-medium tracking-wide">
            {`Question ${index + 1}`}
          </div>
          <div className="mb-4">
            <QuestionPrompt question={q} />
          </div>

          {isSingle && <SingleQuestionEditor question={q} />}
          {isLikert && <LikertQuestionEditor question={q} />}
          {isMulti && <MultiQuestionEditor question={q} />}
          {isText && <TextQuestionEditor question={q} />}
          {isNumber && <NumberQuestionEditor question={q} />}
        </div>
      </div>
      {/* Preview */}
      <div className="my-auto h-[90%] w-full max-w-[40%] flex-shrink-0 rounded-xl border shadow">
        <BuildPreview question={q} />
      </div>
    </div>
  );
}
