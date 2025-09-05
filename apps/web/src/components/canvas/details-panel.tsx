import { Card } from '@aery/ui/components/card';
import { Label } from '@aery/ui/components/label';
import { Input } from '@aery/ui/components/input';
import SettingsSwitch from '@/components/common/settings-switch';
import { Select } from '@aery/ui/components/select';
import type { Question } from '@aery/types';
import { useCanvasStore } from '@/hooks/use-canvas-store';
import LeadGateSettings from '@/components/canvas/settings/lead-gate-settings';
import LogicSettings from '@/components/canvas/settings/logic-settings';
import SingleSettings from './settings/single-settings';
import MultiSettings from './settings/multi-settings';
import ShortTextSettings from './settings/short-text-settings';
import LikertSettings from './settings/likert-settings';
import { BuildQuestionEligibilitySettings } from '@/components/canvas/settings/logic/eligibility-settings';
import {
  useQuizDraftStore,
  useSelectedQuestion,
} from '@/hooks/use-quiz-draft-store';

function EmptyState() {
  return (
    <div className="text-sm text-gray-500">
      Select a question to edit its settings.
    </div>
  );
}

function CommonQuestionSettings({ question }: { question: Question }) {
  const updatePrompt = useQuizDraftStore(s => s.updatePrompt);
  const setOptional = useQuizDraftStore(s => s.setOptional);
  const updateQuestionType = useQuizDraftStore(s => s.updateQuestionType);
  const setShortTextSubtype = useQuizDraftStore(s => s.setShortTextSubtype);

  type TypeValue = 'multiple-choice' | 'short-text' | 'number' | 'likert';
  const currentTypeValue: TypeValue =
    question.type === 'likert'
      ? 'likert'
      : question.type === 'shortText'
        ? (question as unknown as { subtype?: 'text' | 'number' }).subtype ===
          'number'
          ? 'number'
          : 'short-text'
        : 'multiple-choice';

  const toLabel = (value: string): string => {
    if (value === 'likert') return 'Number Scale';
    if (value === 'number') return 'Number';
    if (value === 'short-text') return 'Short Text';
    if (value === 'multiple-choice') return 'Multiple Choice';
    return value
      .split('-')
      .map(s => s.charAt(0).toUpperCase() + s.slice(1))
      .join(' ');
  };

  return (
    <div className="space-y-4">
      <div className="text-xs font-semibold text-gray-500">
        Question Settings
      </div>

      <div>
        <Label className="mb-1 block text-sm font-medium">Question Type</Label>
        <Select.Root
          key={question.id}
          value={currentTypeValue}
          onValueChange={(val: TypeValue) => {
            if (val === 'multiple-choice') {
              const target = question.type === 'multi' ? 'multi' : 'single';
              updateQuestionType(question.id, target);
            } else if (val === 'short-text') {
              updateQuestionType(question.id, 'shortText');
            } else if (val === 'number') {
              updateQuestionType(question.id, 'shortText');
              setShortTextSubtype(question.id, 'number');
            } else if (val === 'likert') {
              updateQuestionType(question.id, 'likert');
            }
          }}
        >
          <Select.Trigger>
            <Select.Value>
              {(value: string) => <span>{toLabel(value)}</span>}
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
                <Select.Item value="multiple-choice">
                  Multiple Choice
                </Select.Item>
                <Select.Item value="short-text">Short Text</Select.Item>
                <Select.Item value="number">Number</Select.Item>
                <Select.Item value="likert">Number Scale</Select.Item>
              </Select.Popup>
            </Select.Positioner>
          </Select.Portal>
        </Select.Root>
      </div>

      <div>
        <Label className="mb-1 block text-sm font-medium">Question text</Label>
        <Input
          className="w-full"
          value={question.prompt ?? ''}
          onChange={e => updatePrompt(question.id, e.target.value)}
        />
      </div>

      <SettingsSwitch
        id={`optional-${question.id}`}
        label="Optional"
        checked={!question.required}
        onCheckedChange={checked => setOptional(question.id, Boolean(checked))}
      />
    </div>
  );
}

function renderSettings(question: Question) {
  switch (question.type) {
    case 'single':
      return <SingleSettings question={question} />;
    case 'multi':
      return <MultiSettings question={question} />;
    case 'likert':
      return <LikertSettings question={question} />;
    case 'shortText':
      return <ShortTextSettings question={question} />;
    default:
      return null;
  }
}

export default function DetailsPanel() {
  const question = useSelectedQuestion();
  const activeTab = useCanvasStore(s => s.activeTab);
  const isLeads = activeTab === 'leads';
  const isLogic = activeTab === 'logic';
  return (
    <Card className="w-96 overflow-y-auto border-0 bg-white/95 p-4 shadow-lg backdrop-blur">
      {isLeads ? (
        <LeadGateSettings />
      ) : isLogic ? (
        <LogicSettings />
      ) : !question ? (
        <EmptyState />
      ) : (
        <div className="space-y-4">
          <CommonQuestionSettings question={question} />
          {renderSettings(question)}
          {useQuizDraftStore.getState().draft?.L?.quizType === 'eligibility' ? (
            <BuildQuestionEligibilitySettings question={question} />
          ) : null}
        </div>
      )}
    </Card>
  );
}
