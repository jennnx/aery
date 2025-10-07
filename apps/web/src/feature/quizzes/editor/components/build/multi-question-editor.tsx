import { Input } from '@aery/ui/components/input';
import type { Question } from '@aery/types';
import { OptionListEditor } from './option-list-editor';
import { useQuizDraftStore } from '@/feature/quizzes/editor/hooks/use-quiz-draft-store';
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from '@aery/ui/components/field';
import { Switch } from '@aery/ui/components/switch';

export function MultiQuestionEditor({
  question,
}: {
  question: Extract<Question, { type: 'multi' }>;
}) {
  const updateQuestionType = useQuizDraftStore(s => s.updateQuestionType);
  const setMinSelections = useQuizDraftStore(s => s.setMinSelections);
  const setMaxSelections = useQuizDraftStore(s => s.setMaxSelections);
  const setAllowCustomInput = useQuizDraftStore(s => s.setAllowCustomInput);

  return (
    <FieldGroup>
      <Field orientation="horizontal">
        <FieldLabel className="text-sm font-medium">
          Allow multiple selections
        </FieldLabel>
        <Switch
          checked={question.type === 'multi'}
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

      <FieldGroup className="grid grid-cols-2 gap-3">
        <Field>
          <FieldLabel className="text-sm font-medium">
            Min selections
          </FieldLabel>
          <Input
            type="number"
            min={0}
            max={question.options.length}
            step={1}
            value={question.validation?.minSelections ?? 0}
            onChange={e => {
              const n = Number(e.target.value);
              const currentMax = question.validation?.maxSelections ?? 1;
              const maxAllowed = Math.max(
                0,
                Math.min(currentMax, question.options.length)
              );
              const min = Number.isFinite(n) && n >= 0 ? n : 0;
              setMinSelections(question.id, Math.min(min, maxAllowed));
            }}
          />
        </Field>
        <Field>
          <FieldLabel className="text-sm font-medium">
            Max selections
          </FieldLabel>
          <Input
            type="number"
            min={question.validation?.minSelections ?? 0}
            max={question.options.length}
            step={1}
            value={question.validation?.maxSelections ?? 1}
            onChange={e => {
              const n = Number(e.target.value);
              const raw = Number.isFinite(n)
                ? n
                : (question.validation?.maxSelections ?? 1);
              const min = question.validation?.minSelections ?? 0;
              const upper = question.options.length;
              setMaxSelections(
                question.id,
                Math.min(Math.max(raw, min), upper)
              );
            }}
          />
        </Field>
      </FieldGroup>
    </FieldGroup>
  );
}
