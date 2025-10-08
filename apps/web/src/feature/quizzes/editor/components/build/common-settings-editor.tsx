import type { Question } from '@aery/types';
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from '@aery/ui/components/field';
import { Input } from '@aery/ui/components/input';
import Select from '@aery/ui/components/select';
import { Switch } from '@aery/ui/components/switch';
import { useQuizDraftStore } from '@/feature/quizzes/editor/hooks/use-quiz-draft-store';
import { useAuthState } from '@/hooks/use-auth-state';
import {
  coerceToUIValue,
  getUIOptionByValue,
  UI_QUESTION_TYPE_OPTIONS,
  type UIQuestionType,
} from '../../lib/ui-question-type-options';
import { CanvasSection } from '../ui/canvas-section';
import { MagicInput } from '../ui/magic-input';

export function CommonSettingsEditor({ q }: { q: Question }) {
  const setOptional = useQuizDraftStore(s => s.setOptional);
  const setHintText = useQuizDraftStore(s => s.setHintText);
  const quizId = useQuizDraftStore(s => s.quizId);
  const { activeBusinessProfileId } = useAuthState();
  const hintEnabled = typeof q.hintText !== 'undefined';

  return (
    <CanvasSection
      title="Question settings"
      subtitle="Choose the answer type and basic behaviors."
    >
      <FieldGroup>
        <Field orientation="horizontal">
          <FieldLabel className="text-sm font-medium">Type</FieldLabel>
          <QuesitonTypeSelect question={q} />
        </Field>
        <Field orientation="horizontal">
          <FieldContent>
            <FieldLabel className="text-sm font-medium">Optional</FieldLabel>
            <FieldDescription>Users can skip this question</FieldDescription>
          </FieldContent>
          <Switch
            id={`optional-${q.id}`}
            checked={!q.required}
            onCheckedChange={checked => setOptional(q.id, checked)}
          />
        </Field>
        <Field orientation="horizontal">
          <FieldLabel className="text-sm font-medium">
            Include hint text
          </FieldLabel>
          <Switch
            id={`hint-${q.id}`}
            checked={hintEnabled}
            onCheckedChange={checked =>
              setHintText(q.id, checked ? (q.hintText ?? '') : null)
            }
          />
        </Field>
        {hintEnabled && (
          <Field>
            {activeBusinessProfileId && quizId ? (
              <MagicInput
                value={q.hintText ?? ''}
                onChange={v => setHintText(q.id, v)}
                placeholder="Provide a short hint for this question"
                businessProfileId={activeBusinessProfileId}
                quizId={quizId}
                target={{
                  kind: 'question',
                  questionId: q.id,
                  field: 'hintText',
                }}
              />
            ) : (
              <Input
                id={`hint-text-${q.id}`}
                value={q.hintText ?? ''}
                onChange={e => setHintText(q.id, e.target.value)}
                placeholder="Provide a short hint for this question"
                className="placeholder:text-muted-foreground/80"
              />
            )}
          </Field>
        )}
      </FieldGroup>
    </CanvasSection>
  );
}

function QuesitonTypeSelect({ question }: { question: Question }) {
  const updateQuestionType = useQuizDraftStore(s => s.updateQuestionType);
  const uiValue: UIQuestionType = coerceToUIValue(question.type);

  return (
    <Select.Root
      value={uiValue}
      onValueChange={(v: UIQuestionType) => {
        const val = v === 'choice' ? 'single' : v;
        updateQuestionType(question.id, val);
      }}
    >
      <Select.Trigger className="max-w-48 cursor-pointer">
        <Select.Value>
          {(value: UIQuestionType) => {
            const opt = getUIOptionByValue(value);
            return opt.label;
          }}
        </Select.Value>
        <Select.Icon />
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner sideOffset={2}>
          <Select.Popup>
            {UI_QUESTION_TYPE_OPTIONS.map(opt => (
              <Select.Item
                className="flex w-full cursor-pointer items-center gap-2"
                key={opt.value}
                value={opt.value}
              >
                <opt.icon className={`stroke-foreground h-3.5 w-3.5`} />
                <Select.ItemText>{opt.label}</Select.ItemText>
              </Select.Item>
            ))}
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  );
}
