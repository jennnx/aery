import { Label } from '@aery/ui/components/label';
import type { Question } from '@aery/types';
import { SingleQuestionEditor } from './editor-types/single-question-editor';
import { MultiQuestionEditor } from './editor-types/multi-question-editor';
import { LikertQuestionEditor } from './editor-types/likert-question-editor';
import { TextQuestionEditor } from './editor-types/text-question-editor';
import { NumberQuestionEditor } from './editor-types/number-question-editor';
import { BuildPreview } from './build-preview';

export function BuildCanvas({ question }: { question: Question }) {
  const q = question;
  const isText = q.type === 'text';
  const isNumber = q.type === 'number';
  const isSingle = q.type === 'single';
  const isMulti = q.type === 'multi';
  const isLikert = q.type === 'likert';
  return (
    <div className="flex h-full w-full gap-8 overflow-y-auto md:gap-16">
      {/* Editor & Configuration */}
      <div className="h-full flex-1">
        <Label className="mb-4 block text-lg">
          {(q.prompt?.trim() ?? '') || 'Untitled question'}
          {q.required && <span className="ml-1 text-red-500">*</span>}
        </Label>

        {isSingle && <SingleQuestionEditor question={q} />}
        {isLikert && <LikertQuestionEditor question={q} />}
        {isMulti && <MultiQuestionEditor question={q} />}
        {isText && <TextQuestionEditor question={q} />}
        {isNumber && <NumberQuestionEditor question={q} />}
      </div>
      {/* Preview */}
      <div className="my-auto h-[90%] w-full max-w-[40%] flex-shrink-0 rounded-xl border shadow">
        <BuildPreview question={q} />
      </div>
    </div>
  );
}
