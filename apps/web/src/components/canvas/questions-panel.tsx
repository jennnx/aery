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
import { useCanvasStore } from '@/hooks/use-canvas-store';
import { Award, SquareTerminal } from 'lucide-react';

function getQuestionTypeIcon(q: Question) {
  if (q.type === 'multi' || q.type === 'single')
    return <CheckSquare className="h-3 w-3" />;
  if (q.type === 'likert') return <BarChart3 className="h-3 w-3" />;
  if (q.type === 'shortText')
    return q.subtype === 'number' ? (
      <Hash className="h-3 w-3" />
    ) : (
      <Type className="h-3 w-3" />
    );
  return <Circle className="h-3 w-3" />;
}

function getQuestionTypeLabel(q: Question) {
  if (q.type === 'multi' || q.type === 'single') return 'Multiple Choice';
  if (q.type === 'likert') return 'Number Scale';
  if (q.type === 'shortText') return q.subtype === 'number' ? 'Number' : 'Text';
  return 'Unknown';
}

export default function QuestionsPanel() {
  const draft = useQuizDraftStore(s => s.draft);
  const addQuestion = useQuizDraftStore(s => s.addQuestion);
  const selectQuestion = useCanvasStore(s => s.selectQuestion);
  const jumpToBuildQuestion = useCanvasStore(s => s.jumpToBuildQuestion);
  const jumpToLeads = useCanvasStore(s => s.jumpToLeads);
  const selectedQuestionId = useCanvasStore(s => s.selectedQuestionId);
  const activeTab = useCanvasStore(s => s.activeTab);
  const isLeads = activeTab === 'leads';
  const isBuild = activeTab === 'build';
  const leadGate = draft?.C?.leadGate;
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
    {
      const idxRaw = leadGate?.leadGateShowBeforeIndex ?? null;
      const insertAt =
        idxRaw === null
          ? arr.length
          : Math.max(0, Math.min(arr.length, Number(idxRaw)));
      arr.splice(insertAt, 0, { kind: 'lead' });
    }
    // Always show Results as the final pseudo-item for logic flows
    arr.push({ kind: 'results' });
    return arr;
  }, [questions, leadGate?.leadGateShowBeforeIndex]);

  const handleAdd = (type: 'single' | 'multi' | 'likert' | 'shortText') => {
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
                onClick={() => {
                  if (!isLogic) {
                    useCanvasStore.getState().setActiveTab('logic');
                  }
                  if (isEligibility) {
                    useCanvasStore.getState().focusLogicResults();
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
            return (
              <div
                key="lead-gate"
                className={`group mb-2 flex items-center gap-2 rounded-lg p-3 transition-colors ${
                  isLeads
                    ? 'border border-pink-200 bg-pink-50'
                    : 'bg-white hover:bg-gray-50'
                }`}
                onClick={() => {
                  if (!isLeads) jumpToLeads();
                }}
              >
                <GripVertical className="h-4 w-4 text-gray-400" />
                <div className="min-w-0 flex-1">
                  <div className="mb-1 flex items-center gap-2">
                    <span className="text-xs font-medium text-gray-500">
                      Lead Capture
                    </span>
                    {leadGate?.enabled ? null : (
                      <Badge variant="outline" className="text-xs">
                        Disabled
                      </Badge>
                    )}
                  </div>
                  <p className="truncate text-sm text-gray-700">
                    Lead gate will appear here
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
              onClick={() => {
                if (!isBuild) {
                  const quizType = draft?.L?.quizType;
                  if (activeTab === 'logic' && quizType === 'eligibility') {
                    useCanvasStore.getState().focusLogicQuestion(question.id);
                  } else {
                    // Jump to Build tab focused on this question
                    jumpToBuildQuestion(question.id);
                  }
                } else {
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
                <div className="mt-1 flex items-center gap-1">
                  <div className="text-gray-400">
                    {getQuestionTypeIcon(question)}
                  </div>
                  <span className="text-xs text-gray-500">
                    {getQuestionTypeLabel(question)}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      <div className="relative border-t border-gray-100 p-2">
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
                {/* By default, multiple choice questions should allow only one selection */}
                <Menu.Item onClick={() => handleAdd('single')}>
                  Multiple Choice
                </Menu.Item>
                <Menu.Item onClick={() => handleAdd('likert')}>
                  Number Scale
                </Menu.Item>
                <Menu.Item onClick={() => handleAdd('shortText')}>
                  Short Text
                </Menu.Item>
              </Menu.Popup>
            </Menu.Positioner>
          </Menu.Portal>
        </Menu.Root>
      </div>
    </Card>
  );
}
