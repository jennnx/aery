import type { Question } from '@aery/types';

export function SingleQuestionPreview({
  question,
}: {
  question: Extract<Question, { type: 'single' }>;
}) {
  return (
    <div className="space-y-3" role="list">
      {question.options.map(option => (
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
      ))}
    </div>
  );
}
