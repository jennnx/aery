import { useMemo } from 'react';
import { Label } from '@aery/ui/components/label';
import { Select } from '@aery/ui/components/select';
import { Button } from '@aery/ui/components/button';
import { Input } from '@aery/ui/components/input';
import { Switch } from '@aery/ui/components/switch';
import { useQuizDraftStore } from '@/hooks/use-quiz-draft-store';
import type {
  Question,
  EligibilityQuestionOverride,
  EligibilityQuestionOverrideRule,
} from '@aery/types';

export function EligibilitySettings() {
  // Placeholder panel (question-level editor is below)
  return (
    <div className="text-xs text-gray-600">
      Configure per-question eligibility in each question's settings below.
    </div>
  );
}

type NumOp = '=' | '!=' | '>' | '>=' | '<' | '<=';

function isNumOp(op: EligibilityQuestionOverrideRule['op']): op is NumOp {
  return (
    op === '=' ||
    op === '!=' ||
    op === '>' ||
    op === '>=' ||
    op === '<' ||
    op === '<='
  );
}

function toNumOp(val: string): NumOp {
  if (
    val === '=' ||
    val === '!=' ||
    val === '>' ||
    val === '>=' ||
    val === '<' ||
    val === '<='
  ) {
    return val;
  }
  return '>';
}

// Local UI facades narrowed for number-based editors
type EligibilityRuleNum = Pick<
  EligibilityQuestionOverrideRule,
  'op' | 'value' | 'outcomeId' | 'shortCircuit'
> & {
  op: NumOp;
  value: number | string | string[];
};

type MCOption = {
  id: string;
  label: string;
  outcomeId?: string | null;
  shortCircuit?: boolean;
};
type NumRuleUI = EligibilityRuleNum;
type EligibilityOverrideUI = EligibilityQuestionOverride;

function OptionRow({
  questionId,
  optionIndex,
  optionLabel,
}: {
  questionId: string;
  optionIndex: number;
  optionLabel: string;
}) {
  const draft = useQuizDraftStore(s => s.draft);
  const setOptionOutcome = useQuizDraftStore(s => s.setOptionOutcome);
  const setOptionShortCircuit = useQuizDraftStore(s => s.setOptionShortCircuit);
  const q = useMemo(
    () => (draft?.Q ?? []).find(q => q.id === questionId),
    [draft, questionId]
  );
  const option = useMemo(() => {
    if (!q || (q.type !== 'single' && q.type !== 'multi')) return null;
    const opts = (q.options ?? []) as MCOption[];
    return opts[optionIndex] ?? null;
  }, [q, optionIndex]);
  const outcomes = useMemo(() => {
    const L = draft?.L;
    return L?.quizType === 'eligibility' ? (L.outcomes ?? []) : [];
  }, [draft]);
  if (!q || !option) return null;
  return (
    <div className="flex items-center justify-between gap-3 rounded border p-2">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <div className="truncate text-sm text-gray-700">
          When {optionLabel} is selected,
        </div>
        <div className="w-56 flex-shrink-0">
          <Select.Root
            value={option.outcomeId ?? ''}
            onValueChange={(val: string) =>
              setOptionOutcome(questionId, optionIndex, val || undefined)
            }
          >
            <Select.Trigger>
              <Select.Value>
                {(value: string) => (
                  <span>
                    {value
                      ? (outcomes.find(o => o.id === value)?.name ??
                        'Unknown result')
                      : 'continue with the quiz'}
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
                  <Select.Item value="">continue with the quiz</Select.Item>
                  {outcomes.map(o => (
                    <Select.Item key={o.id} value={o.id}>
                      go to the {o.name} result page
                    </Select.Item>
                  ))}
                </Select.Popup>
              </Select.Positioner>
            </Select.Portal>
          </Select.Root>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <Switch
          checked={Boolean(option?.shortCircuit)}
          onCheckedChange={v =>
            setOptionShortCircuit(questionId, optionIndex, Boolean(v))
          }
          id={`sc-${questionId}-${optionIndex}`}
        />
        <label
          htmlFor={`sc-${questionId}-${optionIndex}`}
          className="text-xs text-gray-600"
        >
          End quiz early
        </label>
      </div>
    </div>
  );
}

function NumberRuleEditor({ questionId }: { questionId: string }) {
  const addRule = useQuizDraftStore(s => s.addEligibilityRule);
  const updateRule = useQuizDraftStore(s => s.updateEligibilityRule);
  const removeRule = useQuizDraftStore(s => s.removeEligibilityRule);
  const draft = useQuizDraftStore(s => s.draft);
  const outcomes = useMemo(() => {
    const L = draft?.L;
    return L?.quizType === 'eligibility' ? (L.outcomes ?? []) : [];
  }, [draft]);
  const overrides = useMemo((): EligibilityOverrideUI[] => {
    const L = draft?.L;
    if (L?.quizType !== 'eligibility') return [];
    return L.questionOverrides ?? [];
  }, [draft]);
  const current: EligibilityOverrideUI | undefined = overrides.find(
    o => o.questionId === questionId
  );
  const rulesWithOrig = (current?.rules ?? [])
    .map((r, origIdx) => ({ rule: r, origIdx }))
    .filter((x): x is { rule: NumRuleUI; origIdx: number } =>
      isNumOp(x.rule.op)
    );
  return (
    <div className="space-y-2">
      {rulesWithOrig.map(({ rule, origIdx }) => (
        <div
          key={origIdx}
          className="grid grid-cols-12 items-center gap-2 rounded border p-2"
        >
          <div className="col-span-3">
            <Label className="mb-1 block text-xs font-medium">Condition</Label>
            <Select.Root
              value={String(rule.op)}
              onValueChange={(val: string) =>
                updateRule(questionId, origIdx, { op: toNumOp(val) })
              }
            >
              <Select.Trigger>
                <Select.Value />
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
                    <Select.Item value="=">equals</Select.Item>
                    <Select.Item value=">">greater than</Select.Item>
                    <Select.Item value=">=">
                      greater than or equal to
                    </Select.Item>
                    <Select.Item value="<">less than</Select.Item>
                    <Select.Item value="<=">less than or equal to</Select.Item>
                    <Select.Item value="!=">not equal to</Select.Item>
                  </Select.Popup>
                </Select.Positioner>
              </Select.Portal>
            </Select.Root>
          </div>
          <div className="col-span-3">
            <Label className="mb-1 block text-xs font-medium">Value</Label>
            <Input
              type="number"
              step="any"
              value={typeof rule.value === 'number' ? rule.value : 0}
              onChange={e => {
                const v = Number(e.target.value);
                updateRule(questionId, origIdx, {
                  value: Number.isFinite(v)
                    ? v
                    : typeof rule.value === 'number'
                      ? rule.value
                      : 0,
                });
              }}
            />
          </div>
          <div className="col-span-4">
            <Label className="mb-1 block text-xs font-medium">Then</Label>
            <Select.Root
              value={String(rule.outcomeId ?? '')}
              onValueChange={(val: string) =>
                updateRule(questionId, origIdx, { outcomeId: val || undefined })
              }
            >
              <Select.Trigger>
                <Select.Value>
                  {(value: string) => (
                    <span>
                      {value
                        ? (outcomes.find(o => o.id === value)?.name ??
                          'Unknown result')
                        : 'continue with the quiz'}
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
                    <Select.Item value="">continue with the quiz</Select.Item>
                    {outcomes.map(o => (
                      <Select.Item key={o.id} value={o.id}>
                        go to the {o.name} result page
                      </Select.Item>
                    ))}
                  </Select.Popup>
                </Select.Positioner>
              </Select.Portal>
            </Select.Root>
          </div>
          <div className="col-span-2 flex items-center gap-2">
            <Switch
              checked={Boolean(rule.shortCircuit)}
              onCheckedChange={v =>
                updateRule(questionId, origIdx, { shortCircuit: v })
              }
              id={`sc-${questionId}-${origIdx}`}
            />
            <label
              htmlFor={`sc-${questionId}-${origIdx}`}
              className="text-xs text-gray-600"
            >
              End quiz early
            </label>
          </div>
          <div className="col-span-12 flex justify-end">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => removeRule(questionId, origIdx)}
            >
              Remove
            </Button>
          </div>
        </div>
      ))}
      <Button
        variant="outline"
        size="sm"
        onClick={() =>
          addRule(questionId, {
            op: '>' as const,
            value: 0,
            shortCircuit: false,
          })
        }
      >
        Add condition
      </Button>
    </div>
  );
}

export function BuildQuestionEligibilitySettings({
  question,
}: {
  question: Question;
}) {
  const draft = useQuizDraftStore(s => s.draft);
  const quizType = draft?.L?.quizType;
  if (quizType !== 'eligibility') return null;

  return (
    <div className="space-y-3">
      <div className="text-xs font-semibold text-gray-500">
        Eligibility Settings
      </div>

      {question.type === 'single' || question.type === 'multi' ? (
        <div className="space-y-2">
          {(question.options ?? []).map((opt, idx) => (
            <OptionRow
              key={opt.id}
              questionId={question.id}
              optionIndex={idx}
              optionLabel={opt.label}
            />
          ))}
        </div>
      ) : null}

      {question.type === 'shortText' && question.subtype === 'number' ? (
        <NumberRuleEditor questionId={question.id} />
      ) : null}

      {question.type === 'likert' ? (
        <NumberRuleEditor questionId={question.id} />
      ) : null}

      {question.type === 'shortText' && question.subtype === 'text' ? (
        <div className="text-xs text-gray-600">
          No eligibility rules for short text.
        </div>
      ) : null}
    </div>
  );
}
