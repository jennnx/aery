import type { QuestionDraft, TextFormat } from '@aery/types';
import { Field, FieldGroup, FieldLabel } from '@aery/ui/components/field';
import { Input } from '@aery/ui/components/input';
import { Select } from '@aery/ui/components/select';
import { useQuizDraftStore } from '@/feature/quizzes/editor/hooks/use-quiz-draft-store';

const TEXT_FORMAT_OPTIONS = [
  { value: 'freeform', label: 'Freeform' },
  { value: 'workEmail', label: 'Work Email' },
] as const;

export function TextQuestionEditor({
  question,
}: {
  question: Extract<QuestionDraft, { type: 'text' }>;
}) {
  const setTextFormat = useQuizDraftStore(s => s.setTextFormat);
  const setTextMinLength = useQuizDraftStore(s => s.setTextMinLength);
  const setTextMaxLength = useQuizDraftStore(s => s.setTextMaxLength);

  const currentFormat = question.validation?.format ?? 'freeform';
  const isWorkEmail = currentFormat === 'workEmail';

  return (
    <FieldGroup className="flex flex-col gap-3">
      <Field>
        <FieldLabel htmlFor={`text-format-${question.id}`} className="text-sm font-medium">
          Format
        </FieldLabel>
        <Select.Root
          value={currentFormat}
          onValueChange={(v: TextFormat) => setTextFormat(question.id, v)}
        >
          <Select.Trigger id={`text-format-${question.id}`} className="w-full">
            <span>
              {TEXT_FORMAT_OPTIONS.find(opt => opt.value === currentFormat)?.label ?? 'Freeform'}
            </span>
          </Select.Trigger>
          <Select.Portal>
            <Select.Positioner>
              <Select.Popup>
                {TEXT_FORMAT_OPTIONS.map(opt => (
                  <Select.Item key={opt.value} value={opt.value}>
                    {opt.label}
                  </Select.Item>
                ))}
              </Select.Popup>
            </Select.Positioner>
          </Select.Portal>
        </Select.Root>
        {isWorkEmail && (
          <p className="text-muted-foreground mt-1 text-xs">
            Filters out personal email providers like Gmail
          </p>
        )}
      </Field>

      {!isWorkEmail && (
        <div className="grid grid-cols-2 gap-3">
          <Field>
            <FieldLabel htmlFor={`text-min-${question.id}`} className="text-sm font-medium">
              Min length
            </FieldLabel>
            <Input
              id={`text-min-${question.id}`}
              type="number"
              min={0}
              step={1}
              value={question.validation?.minLength ?? 0}
              max={question.validation?.maxLength ?? 280}
              onChange={e => {
                const v = Number.parseInt(e.target.value, 10);
                const next = Number.isFinite(v) && v >= 0 ? v : 0;
                const max = question.validation?.maxLength ?? 280;
                setTextMinLength(question.id, Math.min(next, max));
              }}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor={`text-max-${question.id}`} className="text-sm font-medium">
              Max length
            </FieldLabel>
            <Input
              id={`text-max-${question.id}`}
              type="number"
              min={question.validation?.minLength ?? 0}
              step={1}
              value={question.validation?.maxLength ?? 280}
              onChange={e => {
                const v = Number.parseInt(e.target.value, 10);
                const next = Number.isFinite(v) && v >= 0 ? v : 280;
                const min = question.validation?.minLength ?? 0;
                setTextMaxLength(question.id, Math.max(next, min));
              }}
            />
          </Field>
        </div>
      )}
    </FieldGroup>
  );
}
