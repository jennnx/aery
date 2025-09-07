import { Label } from '@aery/ui/components/label';
import { Input } from '@aery/ui/components/input';
import { Button } from '@aery/ui/components/button';
import type { Question } from '@aery/types';

export function BuildCanvas({ question }: { question: Question }) {
  const q = question;
  const isShortText = q.type === 'shortText';
  const isSingle = q.type === 'single' && 'options' in q;
  const isMulti = q.type === 'multi' && 'options' in q;
  const isLikert = q.type === 'likert' && 'validation' in q;
  return (
    <div className="w-full max-w-md">
      <div className="mb-6">
        <Label className="mb-4 block text-lg">
          {(q.prompt?.trim() ?? '') || 'Untitled question'}
          {q.required && <span className="ml-1 text-red-500">*</span>}
        </Label>

        {isSingle && (
          <div className="space-y-3" role="list">
            {(q as Extract<Question, { type: 'single' }>).options.map(
              option => (
                <div
                  key={option.id}
                  className="flex items-center space-x-3"
                  role="listitem"
                >
                  <div
                    className="h-4 w-4 rounded-full border-2 border-gray-300"
                    aria-hidden="true"
                  />
                  <span>{option.label}</span>
                </div>
              )
            )}
          </div>
        )}

        {isLikert && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              {(() => {
                const likert = q as Extract<Question, { type: 'likert' }>;
                const rawMin =
                  (likert.validation as { min?: number })?.min ?? 1;
                const rawMax =
                  (likert.validation as { max?: number })?.max ?? 5;
                const start = Math.min(rawMin, rawMax);
                const end = Math.max(rawMin, rawMax);
                const MAX_POINTS = 11 as const;
                const count = Math.min(
                  MAX_POINTS,
                  Math.max(0, end - start + 1)
                );
                return Array.from({ length: count }, (_, i) => start + i);
              })().map(value => (
                <div key={value} className="flex flex-col items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-gray-300">
                    <span className="text-sm">{value}</span>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-2 flex justify-between text-xs text-gray-500">
              <span>Strongly Disagree</span>
              <span>Strongly Agree</span>
            </div>
          </div>
        )}

        {isMulti && (
          <div className="space-y-3" role="list">
            {(q as Extract<Question, { type: 'multi' }>).options.map(option => (
              <div
                key={option.id}
                className="flex items-center space-x-3"
                role="listitem"
              >
                <div
                  className="h-4 w-4 rounded border-2 border-gray-300"
                  aria-hidden="true"
                />
                <span>{option.label}</span>
              </div>
            ))}
          </div>
        )}

        {isShortText && (
          <Input
            type={
              (q as Extract<Question, { type: 'shortText' }>).subtype ===
              'number'
                ? 'number'
                : 'text'
            }
            placeholder={
              (q as Extract<Question, { type: 'shortText' }>).subtype ===
              'number'
                ? 'Enter a number...'
                : 'Enter your answer...'
            }
            className="w-full"
            readOnly
            aria-readonly="true"
          />
        )}
      </div>

      <Button className="w-full" type="button" disabled aria-disabled="true">
        Continue
      </Button>
    </div>
  );
}
