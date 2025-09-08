import { Input } from '@aery/ui/components/input';
import type { Question } from '@aery/types';

export function NumberQuestionPreview({
  question,
}: {
  question: Extract<Question, { type: 'number' }>;
}) {
  return (
    <Input
      type="number"
      placeholder={question.placeholder ?? 'Enter a number...'}
      className="w-full"
      readOnly
      aria-readonly="true"
    />
  );
}
