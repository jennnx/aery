import { Card } from '@aery/ui/components/card';
import Menu from '@aery/ui/components/dropdown-menu';
import { Badge } from '@aery/ui/components/badge';
import { GripVertical, Sparkles } from 'lucide-react';
import type { Question } from '@aery/types';
import { useMemo } from 'react';
import { useQuizDraftStore } from '@/hooks/use-quiz-draft-store';
import { useEditorStore } from '@/hooks/use-editor-store';
import { Award } from 'lucide-react';
import {
  UI_QUESTION_TYPE_OPTIONS,
  coerceToUIValue,
  getUIOptionByValue,
} from '@/components/editor/ui-question-type-options';
import { getWelcomeConfig } from '@/lib/quiz-welcome-utils';

export default function QuestionsPanel() {
  const draft = useQuizDraftStore(s => s.draft);
  const addQuestion = useQuizDraftStore(s => s.addQuestion);
  const selectQuestion = useEditorStore(s => s.selectQuestion);
  const selectWelcome = useEditorStore(s => s.selectWelcome);
  const jumpToWelcome = useEditorStore(s => s.jumpToWelcome);
  const jumpToBuildQuestion = useEditorStore(s => s.jumpToBuildQuestion);
  const selectedQuestionId = useEditorStore(s => s.selectedQuestionId);
  const selectedWelcome = useEditorStore(s => s.selectedWelcome);
  const activeTab = useEditorStore(s => s.activeTab);
  const isBuild = activeTab === 'build';
  const questions: Array<Question> = useMemo(() => draft?.Q ?? [], [draft]);
  const welcomeConfig = useMemo(() => getWelcomeConfig(draft), [draft]);

  type Item =
    | { kind: 'welcome' }
    | { kind: 'question'; question: Question }
    | { kind: 'results' };
  const items: Array<Item> = useMemo(() => {
    const arr: Array<Item> = [{ kind: 'welcome' }];
    const questionItems: Array<Item> = questions.map(question => ({
      kind: 'question',
      question,
    }));
    arr.push(...questionItems);
    // Always show Results as the final pseudo-item for quick access
    arr.push({ kind: 'results' });
    return arr;
  }, [questions]);

  const handleAdd = (
    type: 'single' | 'multi' | 'likert' | 'text' | 'number'
  ) => {
    const id = addQuestion(type);
    if (id) selectQuestion(id);
  };

  return (
    <Card className="relative z-10 flex w-80 flex-col border-0 bg-white/95 shadow-lg backdrop-blur">
      <div className="flex-1 overflow-y-auto p-2">
        {items.map((item, idx) => {
          if (item.kind === 'welcome') {
            const selected = isBuild && selectedWelcome;
            const baseClasses = selected
              ? 'border border-blue-200 bg-blue-50'
              : welcomeConfig.enabled
                ? 'hover:bg-gray-50'
                : 'bg-gray-50/80';
            const textMuted = welcomeConfig.enabled
              ? 'text-gray-700'
              : 'text-gray-500';
            return (
              <div
                key="welcome"
                className={`group mb-2 flex items-center gap-3 rounded-lg p-3 transition-colors ${baseClasses} ${
                  isBuild ? 'cursor-pointer' : 'cursor-default'
                }`}
                role="button"
                tabIndex={0}
                aria-current={selected ? 'true' : undefined}
                onClick={() => {
                  if (!isBuild) {
                    jumpToWelcome();
                  } else {
                    selectWelcome();
                  }
                }}
                onKeyDown={e => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    if (!isBuild) {
                      jumpToWelcome();
                    } else {
                      selectWelcome();
                    }
                  }
                }}
              >
                <Sparkles className="h-4 w-4 text-indigo-500" />
                <div className="min-w-0 flex-1">
                  <div className="mb-1 flex items-center gap-2">
                    <span className="text-xs font-medium text-gray-500">
                      Welcome
                    </span>
                    <Badge variant="outline" className="text-xs">
                      {welcomeConfig.layout === 'split'
                        ? 'Half page'
                        : 'Full page'}
                    </Badge>
                    {!welcomeConfig.enabled ? (
                      <Badge variant="secondary" className="text-xs">
                        Disabled
                      </Badge>
                    ) : null}
                  </div>
                  <p className={`truncate text-sm ${textMuted}`}>
                    {welcomeConfig.enabled
                      ? welcomeConfig.title?.trim() ||
                        'Add a title to welcome visitors'
                      : 'Respondents start on Question 1'}
                  </p>
                </div>
              </div>
            );
          }
          if (item.kind === 'results') {
            const isResults = activeTab === 'results';
            return (
              <div
                key="results"
                className={`group mb-2 flex items-center gap-2 rounded-lg p-3 transition-colors ${
                  isResults
                    ? 'border border-indigo-200 bg-indigo-50'
                    : 'bg-white hover:bg-gray-50'
                }`}
                role="button"
                tabIndex={0}
                onClick={() => {
                  if (!isResults) {
                    useEditorStore.getState().setActiveTab('results');
                  }
                }}
                onKeyDown={e => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    if (!isResults) {
                      useEditorStore.getState().setActiveTab('results');
                    }
                  }
                }}
              >
                <GripVertical className="h-4 w-4 text-gray-400" />
                <div className="min-w-0 flex-1">
                  <div className="mb-1 flex items-center gap-2">
                    <span className="text-xs font-medium text-gray-500">
                      Results
                    </span>
                  </div>
                  <p className="truncate text-sm text-gray-700">
                    Craft the AI prompt that powers personalized results
                  </p>
                </div>
                <Award className="h-4 w-4 text-indigo-500" />
              </div>
            );
          }
          const question = item.question;
          const questionNumber =
            items.slice(0, idx).filter(it => it.kind === 'question').length + 1;
          const selected = isBuild && selectedQuestionId === question.id;
          return (
            <div
              key={question.id}
              className={`group mb-2 flex items-center gap-2 rounded-lg p-3 ${
                selected
                  ? 'border border-blue-200 bg-blue-50'
                  : 'hover:bg-gray-50'
              } ${isBuild ? 'cursor-pointer' : 'cursor-default'}`}
              role={isBuild ? 'button' : undefined}
              tabIndex={isBuild ? 0 : -1}
              aria-current={selected ? 'true' : undefined}
              onClick={() => {
                if (!isBuild) {
                  // Always route to Build tab focused on this question when not already in Build
                  jumpToBuildQuestion(question.id);
                } else {
                  selectQuestion(question.id);
                }
              }}
              onKeyDown={e => {
                if (!isBuild) return;
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  selectQuestion(question.id);
                }
              }}
            >
              <GripVertical className="h-4 w-4 text-gray-400" />
              <div className="min-w-0 flex-1">
                <div className="mb-1 flex items-center gap-2">
                  <span className="text-xs font-medium text-gray-500">
                    Q{questionNumber}
                  </span>
                  {!question.required && (
                    <Badge variant="outline" className="text-xs">
                      Optional
                    </Badge>
                  )}
                </div>
                <p className="truncate text-sm">
                  {question.prompt?.trim()
                    ? question.prompt
                    : 'Untitled question'}
                </p>
                <div className="mt-1 flex items-center gap-2">
                  {(() => {
                    const opt = getUIOptionByValue(
                      coerceToUIValue(question.type)
                    );
                    const Icon = opt.icon;
                    return (
                      <>
                        <div className="flex h-5 w-5 items-center justify-center rounded border border-gray-200 bg-white text-gray-500">
                          <Icon className="h-3 w-3" />
                        </div>
                        <span className="text-xs text-gray-600">
                          {opt.label}
                        </span>
                      </>
                    );
                  })()}
                </div>
              </div>
            </div>
          );
        })}
      </div>
      <div className="relative border-t border-gray-100 p-2">
        <AddQuestionMenu onAdd={handleAdd} />
      </div>
    </Card>
  );
}

type AddQuestionMenuProps = {
  onAdd: (type: 'single' | 'multi' | 'likert' | 'text' | 'number') => void;
};

function AddQuestionMenu({ onAdd }: AddQuestionMenuProps) {
  return (
    <Menu.Root>
      <Menu.Trigger className="border-input bg-background ring-offset-background hover:bg-accent hover:text-accent-foreground focus-visible:ring-ring inline-flex w-full items-center justify-center gap-2 rounded-md border px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50">
        Add Question
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner
          className="z-50 w-[var(--anchor-width)] outline-none"
          side="top"
          align="center"
          positionMethod="fixed"
          sideOffset={8}
        >
          <Menu.Popup>
            {UI_QUESTION_TYPE_OPTIONS.map(opt => (
              <Menu.Item
                key={opt.value}
                onClick={() =>
                  onAdd(
                    (opt.value === 'choice' ? 'single' : opt.value) as
                      | 'single'
                      | 'multi'
                      | 'likert'
                      | 'text'
                      | 'number'
                  )
                }
              >
                <div className="flex items-center gap-2 py-1.5">
                  <div className="flex h-7 w-7 items-center justify-center rounded-md border border-gray-200 bg-white">
                    {(() => {
                      const Icon = opt.icon;
                      return <Icon className={`h-4 w-4 ${opt.iconClass}`} />;
                    })()}
                  </div>
                  <div className="flex flex-col">
                    <span className="text-sm font-medium text-gray-900">
                      {opt.label}
                    </span>
                  </div>
                </div>
              </Menu.Item>
            ))}
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}
