import { Label } from '@aery/ui/components/label';
import { Button } from '@aery/ui/components/button';
import type { Question } from '@aery/types';
import { SingleQuestionPreview } from './types/single-question-preview';
import { MultiQuestionPreview } from './types/multi-question-preview';
import { LikertQuestionPreview } from './types/likert-question-preview';
import { TextQuestionPreview } from './types/text-question-preview';
import { NumberQuestionPreview } from './types/number-question-preview';

export function BuildCanvas({ question }: { question: Question }) {
  const q = question;
  const isText = q.type === 'text';
  const isNumber = q.type === 'number';
  const isSingle = q.type === 'single';
  const isMulti = q.type === 'multi';
  const isLikert = q.type === 'likert';
  return (
    <div className="w-full max-w-md">
      <div className="mb-6">
        <Label className="mb-4 block text-lg">
          {(q.prompt?.trim() ?? '') || 'Untitled question'}
          {q.required && <span className="ml-1 text-red-500">*</span>}
        </Label>

        {isSingle && (
          <SingleQuestionPreview
            question={q as Extract<Question, { type: 'single' }>}
          />
        )}

        {isLikert && (
          <LikertQuestionPreview
            question={q as Extract<Question, { type: 'likert' }>}
          />
        )}

        {isMulti && (
          <MultiQuestionPreview
            question={q as Extract<Question, { type: 'multi' }>}
          />
        )}

        {isText && (
          <TextQuestionPreview
            question={q as Extract<Question, { type: 'text' }>}
          />
        )}
        {isNumber && (
          <NumberQuestionPreview
            question={q as Extract<Question, { type: 'number' }>}
          />
        )}
      </div>

      <Button className="w-full" type="button" disabled aria-disabled="true">
        Continue
      </Button>
    </div>
  );
}
