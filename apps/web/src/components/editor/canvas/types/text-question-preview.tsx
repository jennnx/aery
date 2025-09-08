import { Input } from '@aery/ui/components/input';
import type { Question } from '@aery/types';

export function TextQuestionPreview({
  question,
}: {
  question: Extract<Question, { type: 'text' }>;
}) {
  return (
    <Input
      type="text"
      placeholder={question.placeholder ?? 'Enter your answer...'}
      className="w-full"
      readOnly
      aria-readonly="true"
    />
  );
}
