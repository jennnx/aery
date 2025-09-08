import type { Question } from '@aery/types';

export function LikertQuestionPreview({
  question,
}: {
  question: Extract<Question, { type: 'likert' }>;
}) {
  const rawMin = question.validation?.min ?? 1;
  const rawMax = question.validation?.max ?? 5;
  const start = Math.min(rawMin, rawMax);
  const end = Math.max(rawMin, rawMax);
  const MAX_POINTS = 11 as const;
  const count = Math.min(MAX_POINTS, Math.max(0, end - start + 1));
  const values = Array.from({ length: count }, (_, i) => start + i);
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        {values.map(value => (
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
  );
}
