import { Label } from '@aery/ui/components/label';
import { Input } from '@aery/ui/components/input';
import SettingsSwitch from '@/components/common/settings-switch';
import { Button } from '@aery/ui/components/button';
import { Trash2 } from 'lucide-react';
import { useQuizDraftStore } from '@/hooks/use-quiz-draft-store';
import { Select } from '@aery/ui/components/select';
import { Switch } from '@aery/ui/components/switch';

export default function MultiSettings({
  question,
}: {
  question: {
    id: string;
    type: 'multi';
    validation: { minSelections?: number; maxSelections?: number } | undefined;
    options: Array<{ id: string; label: string }> | undefined;
    prompt: string;
    required: boolean;
    hintText?: string;
  };
}) {
  const updateQuestionType = useQuizDraftStore(s => s.updateQuestionType);
  const updateOptionLabel = useQuizDraftStore(s => s.updateOptionLabel);
  const removeOption = useQuizDraftStore(s => s.removeOption);
  const addOption = useQuizDraftStore(s => s.addOption);
  const setMinSelections = useQuizDraftStore(s => s.setMinSelections);
  const setMaxSelections = useQuizDraftStore(s => s.setMaxSelections);
  const draft = useQuizDraftStore(s => s.draft);
  const setOptionOutcome = useQuizDraftStore(s => s.setOptionOutcome);
  const setOptionShortCircuit = useQuizDraftStore(s => s.setOptionShortCircuit);
  return (
    <div className="space-y-4">
      <SettingsSwitch
        label="Allow multiple selections"
        defaultChecked={true}
        onCheckedChange={checked =>
          updateQuestionType(question.id, checked ? 'multi' : 'single')
        }
      />

      <div>
        <Label className="mb-2 block text-sm font-medium">Answer Options</Label>
        <div className="space-y-2">
          {(question.options ?? []).map((option, idx) => (
            <div key={option.id} className="space-y-2 rounded border p-2">
              <div className="flex items-center gap-2">
                <Input
                  value={option.label}
                  onChange={e => updateOptionLabel(question.id, idx, e.target.value)}
                  className="flex-1"
                />
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-8 w-8 p-0"
                  aria-label="Remove option"
                  title="Remove option"
                  onClick={() => removeOption(question.id, idx)}
                >
                  <Trash2 className="h-3 w-3" />
                </Button>
              </div>

              {draft?.L?.quizType === 'eligibility' && (
                <div className="flex items-center gap-3">
                  <div className="w-56">
                    <Select.Root
                      value={option.outcomeId ?? ''}
                      onValueChange={(val: string) => setOptionOutcome(question.id, idx, val || null)}
                    >
                      <Select.Trigger>
                        <Select.Value>
                          {(value: string) => (
                            <span>
                              {value
                                ? (() => {
                                    const L = draft?.L;
                                    const outcomes = L?.quizType === 'eligibility' ? (L.outcomes ?? []) : [];
                                    const found = outcomes.find(o => o.id === value);
                                    return found ? found.name : 'Unknown result';
                                  })()
                                : 'Route with AI'}
                            </span>
                          )}
                        </Select.Value>
                      </Select.Trigger>
                      <Select.Portal>
                        <Select.Positioner
                          className="z-[9999] outline-none select-none"
                          side="bottom"
                          align="center"
                          sideOffset={8}
                          positionMethod="absolute"
                        >
                          <Select.Popup>
                            <Select.Item value="">Route with AI</Select.Item>
                            {(() => {
                              const L = draft?.L;
                              const outcomes = L?.quizType === 'eligibility' ? (L.outcomes ?? []) : [];
                              return outcomes;
                            })().map(o => (
                              <Select.Item key={o.id} value={o.id}>
                                {o.name}
                              </Select.Item>
                            ))}
                          </Select.Popup>
                        </Select.Positioner>
                      </Select.Portal>
                    </Select.Root>
                  </div>
                  <div className="flex items-center gap-2">
                    <Switch
                      checked={Boolean((option as any).shortCircuit)}
                      onCheckedChange={v => setOptionShortCircuit(question.id, idx, v)}
                      id={`sc-${option.id}`}
                    />
                    <label htmlFor={`sc-${option.id}`} className="text-xs text-gray-600">
                      End quiz early when selected
                    </label>
                  </div>
                </div>
              )}
            </div>
          ))}
          <Button
            variant="outline"
            size="sm"
            className="w-full"
            onClick={() => addOption(question.id)}
          >
            Add Option
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label className="mb-2 block text-sm font-medium">
            Min selections
          </Label>
          <Input
            type="number"
            value={question.validation?.minSelections ?? 0}
            onChange={e => {
              const n = Number(e.target.value);
              setMinSelections(question.id, Number.isNaN(n) ? 0 : n);
            }}
          />
        </div>
        <div>
          <Label className="mb-2 block text-sm font-medium">
            Max selections
          </Label>
          <Input
            type="number"
            value={question.validation?.maxSelections ?? 1}
            onChange={e => {
              const n = Number(e.target.value);
              const fallback = question.validation?.maxSelections ?? 1;
              setMaxSelections(question.id, Number.isNaN(n) ? fallback : n);
            }}
          />
        </div>
      </div>
    </div>
  );
}
