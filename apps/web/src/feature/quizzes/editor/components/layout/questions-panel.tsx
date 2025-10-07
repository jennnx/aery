import { Card } from '@aery/ui/components/card';
import Menu from '@aery/ui/components/dropdown-menu';
import { Badge } from '@aery/ui/components/badge';
import {
  GripVertical,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  Award,
} from 'lucide-react';
import type { Question } from '@aery/types';
import { useMemo, useState } from 'react';
import { useQuizDraftStore } from '@/feature/quizzes/editor/hooks/use-quiz-draft-store';
import { useEditorStore } from '@/feature/quizzes/editor/hooks/use-editor-store';
import {
  UI_QUESTION_TYPE_OPTIONS,
  coerceToUIValue,
  getUIOptionByValue,
} from '@/feature/quizzes/editor/lib/ui-question-type-options';
import { getWelcomeConfig } from '@/lib/quiz-welcome-utils';
import { motion, AnimatePresence } from '@aery/ui/lib/motion';

export default function QuestionsPanel() {
  const [isCollapsed, setIsCollapsed] = useState(false);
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
    <Card
      className={`relative z-10 flex ${isCollapsed ? 'w-12' : 'w-80'} flex-col border-0 bg-white/95 shadow-lg backdrop-blur transition-all duration-200`}
    >
      <div className="flex-1 overflow-y-auto p-2">
        <AnimatePresence initial={false}>
          {items.map((item, idx) => {
            if (item.kind === 'welcome') {
              const selected = isBuild && selectedWelcome;
              const textMuted = welcomeConfig.enabled
                ? 'text-gray-700'
                : 'text-gray-500';
              if (isCollapsed) {
                return (
                  <motion.div
                    key="welcome"
                    className={`group relative mb-2 flex h-8 w-8 items-center justify-center rounded-md border ${
                      selected
                        ? 'border-blue-200 bg-blue-50'
                        : 'border-gray-200 bg-white hover:bg-gray-50'
                    } ${isBuild ? 'cursor-pointer' : 'cursor-default'}`}
                    role="button"
                    tabIndex={0}
                    aria-current={selected ? 'true' : undefined}
                    title={
                      welcomeConfig.enabled ? 'Welcome' : 'Welcome (disabled)'
                    }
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
                    layout
                    initial={{ opacity: 0, y: 8, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -8, scale: 0.98 }}
                    transition={{ duration: 0.18, ease: [0.4, 0, 0.2, 1] }}
                  >
                    <Sparkles className="h-4 w-4 text-indigo-500" />
                  </motion.div>
                );
              }
              return (
                <motion.div
                  key="welcome"
                  className={`group relative mb-2 flex items-center gap-3 rounded-lg border border-transparent p-3 transition-colors duration-200 ease-out ${
                    welcomeConfig.enabled
                      ? 'bg-white hover:bg-gray-50'
                      : 'bg-gray-50/80'
                  } ${isBuild ? 'cursor-pointer' : 'cursor-default'}`}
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
                  layout
                  initial={{ opacity: 0, y: 8, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -8, scale: 0.98 }}
                  transition={{ duration: 0.18, ease: [0.4, 0, 0.2, 1] }}
                >
                  {selected ? (
                    <motion.div
                      layoutId="question-selected-highlight"
                      className={`pointer-events-none absolute inset-0 z-0 rounded-lg border ${
                        welcomeConfig.enabled
                          ? 'border-blue-200 bg-blue-50'
                          : 'border-gray-200 bg-gray-50/80'
                      }`}
                      transition={{
                        type: 'spring',
                        stiffness: 500,
                        damping: 40,
                        mass: 0.6,
                      }}
                    />
                  ) : null}
                  <Sparkles className="relative z-10 h-4 w-4 text-indigo-500" />
                  <div className="relative z-10 min-w-0 flex-1">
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
                </motion.div>
              );
            }
            if (item.kind === 'results') {
              const isResults = activeTab === 'results';
              if (isCollapsed) {
                return (
                  <motion.div
                    key="results"
                    className={`group relative mb-2 flex h-8 w-8 items-center justify-center rounded-md border ${
                      isResults
                        ? 'border-indigo-200 bg-indigo-50'
                        : 'border-gray-200 bg-white hover:bg-gray-50'
                    }`}
                    role="button"
                    tabIndex={0}
                    title="Results"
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
                    layout
                    initial={{ opacity: 0, y: 8, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -8, scale: 0.98 }}
                    transition={{ duration: 0.18, ease: [0.4, 0, 0.2, 1] }}
                  >
                    <Award className="h-4 w-4 text-indigo-500" />
                  </motion.div>
                );
              }
              return (
                <motion.div
                  key="results"
                  className={`group relative mb-2 flex items-center gap-2 rounded-lg border border-transparent bg-white p-3 transition-colors duration-200 ease-out hover:bg-gray-50`}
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
                  layout
                  initial={{ opacity: 0, y: 8, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -8, scale: 0.98 }}
                  transition={{ duration: 0.18, ease: [0.4, 0, 0.2, 1] }}
                >
                  {isResults ? (
                    <motion.div
                      layoutId="question-selected-highlight"
                      className="pointer-events-none absolute inset-0 z-0 rounded-lg border border-indigo-200 bg-indigo-50"
                      transition={{
                        type: 'spring',
                        stiffness: 500,
                        damping: 40,
                        mass: 0.6,
                      }}
                    />
                  ) : null}
                  <GripVertical className="relative z-10 h-4 w-4 text-gray-400" />
                  <div className="relative z-10 min-w-0 flex-1">
                    <div className="mb-1 flex items-center gap-2">
                      <span className="text-xs font-medium text-gray-500">
                        Results
                      </span>
                    </div>
                    <p className="truncate text-sm text-gray-700">
                      Craft the AI prompt that powers personalized results
                    </p>
                  </div>
                  <Award className="relative z-10 h-4 w-4 text-indigo-500" />
                </motion.div>
              );
            }
            const question = item.question;
            const questionNumber =
              items.slice(0, idx).filter(it => it.kind === 'question').length +
              1;
            const selected = isBuild && selectedQuestionId === question.id;
            if (isCollapsed) {
              return (
                <motion.div
                  key={question.id}
                  className={`group relative mb-2 flex h-8 w-8 items-center justify-center rounded-md border ${
                    selected
                      ? 'border-blue-200 bg-blue-50'
                      : 'border-gray-200 bg-white hover:bg-gray-50'
                  } ${isBuild ? 'cursor-pointer' : 'cursor-default'}`}
                  role={isBuild ? 'button' : undefined}
                  tabIndex={isBuild ? 0 : -1}
                  aria-current={selected ? 'true' : undefined}
                  title={question.prompt?.trim() || 'Untitled question'}
                  onClick={() => {
                    if (!isBuild) {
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
                  layout
                  initial={{ opacity: 0, y: 8, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -8, scale: 0.98 }}
                  transition={{ duration: 0.18, ease: [0.4, 0, 0.2, 1] }}
                >
                  <span className="text-xs font-medium text-gray-700">
                    {questionNumber}
                  </span>
                </motion.div>
              );
            }
            return (
              <motion.div
                key={question.id}
                className={`group relative mb-2 flex items-center gap-2 rounded-lg border border-transparent bg-white p-3 transition-colors duration-200 ease-out hover:bg-gray-50 ${
                  isBuild ? 'cursor-pointer' : 'cursor-default'
                }`}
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
                layout
                initial={{ opacity: 0, y: 8, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -8, scale: 0.98 }}
                transition={{ duration: 0.18, ease: [0.4, 0, 0.2, 1] }}
              >
                {selected ? (
                  <motion.div
                    layoutId="question-selected-highlight"
                    className="pointer-events-none absolute inset-0 z-0 rounded-lg border border-blue-200 bg-blue-50"
                    transition={{
                      type: 'spring',
                      stiffness: 500,
                      damping: 40,
                      mass: 0.6,
                    }}
                  />
                ) : null}
                <GripVertical className="relative z-10 h-4 w-4 text-gray-400" />
                <div className="relative z-10 min-w-0 flex-1">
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
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
      <div className="relative border-t border-gray-100 p-2">
        <div className="flex gap-1">
          <button
            type="button"
            aria-label={
              isCollapsed
                ? 'Expand questions panel'
                : 'Collapse questions panel'
            }
            aria-pressed={isCollapsed}
            onClick={() => setIsCollapsed(v => !v)}
            className="border-input hover:bg-accent rounded-md border px-2"
          >
            {isCollapsed ? (
              <ChevronRight className="h-6 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-5" />
            )}
          </button>
          {!isCollapsed && (
            <div className="min-w-0 flex-1">
              <AddQuestionMenu onAdd={handleAdd} />
            </div>
          )}
        </div>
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
