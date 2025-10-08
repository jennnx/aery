import type { Question } from '@aery/types';
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from '@aery/ui/components/field';
import { Switch } from '@aery/ui/components/switch';
import { useQuizDraftStore } from '@/feature/quizzes/editor/hooks/use-quiz-draft-store';
import { OptionListEditor } from './option-list-editor';

export function SingleQuestionEditor({
  question,
}: {
  question: Extract<Question, { type: 'single' }>;
}) {
  const updateQuestionType = useQuizDraftStore(s => s.updateQuestionType);
  const setAllowCustomInput = useQuizDraftStore(s => s.setAllowCustomInput);

  return (
    <FieldGroup>
      <Field orientation="horizontal">
        <FieldLabel className="text-sm font-medium">
          Allow multiple selections
        </FieldLabel>
        <Switch
          id={`allow-multi-${question.id}`}
          checked={false}
          onCheckedChange={checked =>
            updateQuestionType(question.id, checked ? 'multi' : 'single')
          }
        />
      </Field>

      <Field orientation="horizontal">
        <FieldContent>
          <FieldLabel className="text-sm font-medium">
            Allow custom answers
          </FieldLabel>
          <FieldDescription>Users can type in custom answers</FieldDescription>
        </FieldContent>
        <Switch
          id={`allow-custom-${question.id}`}
          checked={Boolean(question.allowCustomInput)}
          onCheckedChange={checked =>
            setAllowCustomInput(question.id, Boolean(checked))
          }
        />
      </Field>

      <OptionListEditor questionId={question.id} options={question.options} />
    </FieldGroup>
  );
}
