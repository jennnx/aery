import { Card } from '@aery/ui/components/card';
import Menu from '@aery/ui/components/dropdown-menu';
import { Badge } from '@aery/ui/components/badge';
import {
  Circle,
  BarChart3,
  Type,
  Hash,
  GripVertical,
  CheckSquare,
} from 'lucide-react';
import type { Question } from '@aery/types';
import { useMemo } from 'react';
import { useQuizDraftStore } from '@/hooks/use-quiz-draft-store';
import { useEditorStore } from '@/hooks/use-editor-store';
import { Award } from 'lucide-react';

function getQuestionTypeIcon(q: Question) {
  if (q.type === 'multi' || q.type === 'single')
    return <CheckSquare className="h-3 w-3" />;
  if (q.type === 'likert') return <BarChart3 className="h-3 w-3" />;
  if (q.type === 'number') return <Hash className="h-3 w-3" />;
  if (q.type === 'text') return <Type className="h-3 w-3" />;
  return <Circle className="h-3 w-3" />;
}

function getQuestionTypeLabel(q: Question) {
  if (q.type === 'multi' || q.type === 'single') return 'Multiple Choice';
  if (q.type === 'likert') return 'Number Scale';
  if (q.type === 'number') return 'Number';
  if (q.type === 'text') return 'Text';
  return 'Unknown';
}

export default function QuestionsPanel() {
  const draft = useQuizDraftStore(s => s.draft);
  const addQuestion = useQuizDraftStore(s => s.addQuestion);
  const selectQuestion = useEditorStore(s => s.selectQuestion);
  const jumpToBuildQuestion = useEditorStore(s => s.jumpToBuildQuestion);
  const jumpToLeads = useEditorStore(s => s.jumpToLeads);
  const selectedQuestionId = useEditorStore(s => s.selectedQuestionId);
  const activeTab = useEditorStore(s => s.activeTab);
  const isLeads = activeTab === 'leads';
  const isBuild = activeTab === 'build';
  const lead = draft?.C?.lead;
  const questions: Array<Question> = useMemo(() => draft?.Q ?? [], [draft]);

  type Item =
    | { kind: 'question'; question: Question }
    | { kind: 'lead' }
    | { kind: 'results' };
  const items: Array<Item> = useMemo(() => {
    const arr: Array<Item> = questions.map(q => ({
      kind: 'question',
      question: q,
    }));
    arr.push({ kind: 'lead' });
    // Always show Results as the final pseudo-item for logic flows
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
          if (item.kind === 'results') {
            const isLogic = activeTab === 'logic';
            const quizType = draft?.L?.quizType;
            const isEligibility = quizType === 'eligibility';
            return (
              <div
                key="results"
                className={`group mb-2 flex items-center gap-2 rounded-lg p-3 transition-colors ${
                  isLogic && isEligibility
                    ? 'border border-emerald-200 bg-emerald-50'
                    : 'bg-white hover:bg-gray-50'
                }`}
                role="button"
                tabIndex={0}
                onClick={() => {
                  if (!isLogic) {
                    if (isEligibility) {
                      useEditorStore.getState().focusLogicResults(); // also sets tab
                    } else {
                      useEditorStore.getState().setActiveTab('logic');
                    }
                  }
                }}
                onKeyDown={e => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    if (!isLogic) {
                      if (isEligibility) {
                        useEditorStore.getState().focusLogicResults();
                      } else {
                        useEditorStore.getState().setActiveTab('logic');
                      }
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
                    {!isEligibility && (
                      <Badge variant="outline" className="text-xs">
                        {draft?.L?.quizType ?? 'unknown'}
                      </Badge>
                    )}
                  </div>
                  <p className="truncate text-sm text-gray-700">
                    Configure outcomes and AI routing
                  </p>
                </div>
                <Award className="h-4 w-4 text-emerald-500" />
              </div>
            );
          }
          if (item.kind === 'lead') {
            const hasFields =
              (lead?.fields?.length ?? 0) > 0 ||
              (lead?.customFields?.length ?? 0) > 0;
            return (
              <div
                key="lead"
                className={`group mb-2 flex items-center gap-2 rounded-lg p-3 transition-colors ${
                  isLeads
                    ? 'border border-pink-200 bg-pink-50'
                    : 'bg-white hover:bg-gray-50'
                }`}
                role="button"
                tabIndex={0}
                onClick={() => {
                  if (!isLeads) jumpToLeads();
                }}
                onKeyDown={e => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    if (!isLeads) jumpToLeads();
                  }
                }}
              >
                <GripVertical className="h-4 w-4 text-gray-400" />
                <div className="min-w-0 flex-1">
                  <div className="mb-1 flex items-center gap-2">
                    <span className="text-xs font-medium text-gray-500">
                      Lead Collection
                    </span>
                    {!hasFields ? (
                      <Badge variant="outline" className="text-xs">
                        No fields
                      </Badge>
                    ) : null}
                  </div>
                  <p className="truncate text-sm text-gray-700">
                    Lead info collected via chat
                  </p>
                </div>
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
                  <div className="flex h-5 w-5 items-center justify-center rounded border border-gray-200 bg-white text-gray-500">
                    {getQuestionTypeIcon(question)}
                  </div>
                  <span className="text-xs text-gray-600">
                    {getQuestionTypeLabel(question)}
                  </span>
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
            <Menu.Item onClick={() => onAdd('single')}>
              <div className="flex items-center gap-2 py-1.5">
                <div className="flex h-7 w-7 items-center justify-center rounded-md border border-gray-200 bg-white">
                  <CheckSquare className="h-4 w-4 text-blue-600" />
                </div>
                <div className="flex flex-col">
                  <span className="text-sm font-medium text-gray-900">
                    Multiple Choice
                  </span>
                </div>
              </div>
            </Menu.Item>
            <Menu.Item onClick={() => onAdd('likert')}>
              <div className="flex items-center gap-2 py-1.5">
                <div className="flex h-7 w-7 items-center justify-center rounded-md border border-gray-200 bg-white">
                  <BarChart3 className="h-4 w-4 text-amber-600" />
                </div>
                <div className="flex flex-col">
                  <span className="text-sm font-medium text-gray-900">
                    Number Scale
                  </span>
                </div>
              </div>
            </Menu.Item>
            <Menu.Item onClick={() => onAdd('text')}>
              <div className="flex items-center gap-2 py-1.5">
                <div className="flex h-7 w-7 items-center justify-center rounded-md border border-gray-200 bg-white">
                  <Type className="h-4 w-4 text-violet-600" />
                </div>
                <div className="flex flex-col">
                  <span className="text-sm font-medium text-gray-900">
                    Text
                  </span>
                </div>
              </div>
            </Menu.Item>
            <Menu.Item onClick={() => onAdd('number')}>
              <div className="flex items-center gap-2 py-1.5">
                <div className="flex h-7 w-7 items-center justify-center rounded-md border border-gray-200 bg-white">
                  <Hash className="h-4 w-4 text-violet-600" />
                </div>
                <div className="flex flex-col">
                  <span className="text-sm font-medium text-gray-900">
                    Number
                  </span>
                </div>
              </div>
            </Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}
