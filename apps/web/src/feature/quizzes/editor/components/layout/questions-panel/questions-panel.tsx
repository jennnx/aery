import type { QuestionDraft } from '@aery/types';
import { Card } from '@aery/ui/components/card';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@aery/ui/components/tooltip';
import { AnimatePresence } from '@aery/ui/lib/motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { DndProvider } from 'react-dnd';
import { HTML5Backend } from 'react-dnd-html5-backend';
import { useEditorStore } from '@/feature/quizzes/editor/hooks/use-editor-store';
import { useLocalQuestionsCollapsed } from '@/feature/quizzes/editor/hooks/use-local-questions-collapsed';
import { useQuizDraftStore } from '@/feature/quizzes/editor/hooks/use-quiz-draft-store';
import { getOS } from '@/lib/get-operating-system';
import { getWelcomeConfig } from '@/lib/quiz-welcome-utils';
import AddQuestionMenu from './add-question-menu';
import QuestionItem from './question-item';
import ResultsItem from './results-item';
import WelcomeItem from './welcome-item';

const ITEM_TYPE = 'QUESTION';

export default function QuestionsPanel() {
  const [isCollapsed, setIsCollapsed] = useLocalQuestionsCollapsed();
  const [forceCollapsed, setForceCollapsed] = useState(false);
  const isWorkbenchOpen = useEditorStore(s => s.isWorkbenchOpen);

  // Auto-collapse questions panel when workbench opens (only if not already collapsed)
  useEffect(() => {
    if (isWorkbenchOpen && !isCollapsed) {
      setForceCollapsed(true);
      setIsCollapsed(true);
    }
  }, [isWorkbenchOpen, isCollapsed, setIsCollapsed]);

  // Restore to expanded if force-collapsed when workbench closes
  useEffect(() => {
    if (!isWorkbenchOpen && forceCollapsed) {
      setIsCollapsed(false);
      setForceCollapsed(false);
    }
  }, [isWorkbenchOpen, forceCollapsed, setIsCollapsed]);

  const handleToggle = () => {
    if (isWorkbenchOpen) return; // Disabled when open
    setIsCollapsed(!isCollapsed);
    setForceCollapsed(false); // Reset force flag on manual toggle
  };

  const draft = useQuizDraftStore(s => s.draft);
  const addQuestion = useQuizDraftStore(s => s.addQuestion);
  const removeQuestionWithCleanup = useQuizDraftStore(s => s.removeQuestionWithCleanup);
  const reorderQuestions = useQuizDraftStore(s => s.reorderQuestions);
  const selectQuestion = useEditorStore(s => s.selectQuestion);
  const selectWelcome = useEditorStore(s => s.selectWelcome);
  const jumpToWelcome = useEditorStore(s => s.jumpToWelcome);
  const jumpToBuildQuestion = useEditorStore(s => s.jumpToBuildQuestion);
  const selectedQuestionId = useEditorStore(s => s.selectedQuestionId);
  const selectedWelcome = useEditorStore(s => s.selectedWelcome);
  const activeTab = useEditorStore(s => s.activeTab);
  const isBuild = activeTab === 'build';
  const isDesign = activeTab === 'design';
  const questions: Array<QuestionDraft> = useMemo(() => draft?.Q ?? [], [draft]);
  const welcomeConfig = useMemo(() => getWelcomeConfig(draft), [draft]);

  type Item =
    | { kind: 'welcome' }
    | { kind: 'question'; question: QuestionDraft }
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

  const handleAdd = (type: 'single' | 'multi' | 'likert' | 'text' | 'number') => {
    const id = addQuestion(type);
    if (id) selectQuestion(id);
  };

  const handleDelete = (questionId: string) => {
    removeQuestionWithCleanup(questionId);
  };

  const moveQuestion = useCallback(
    (dragIndex: number, hoverIndex: number) => {
      reorderQuestions(dragIndex, hoverIndex);
    },
    [reorderQuestions]
  );

  return (
    <TooltipProvider>
      <DndProvider backend={HTML5Backend}>
        <Card
          className={`relative z-10 flex h-full ${isCollapsed ? 'w-12' : 'w-80'} flex-col border-0 bg-white/95 shadow-lg backdrop-blur transition-all duration-200`}
        >
          <div className="flex-1 overflow-y-auto p-2">
            <AnimatePresence initial={false}>
              {items.map((item, idx) => {
                if (item.kind === 'welcome') {
                  return (
                    <WelcomeItem
                      key="welcome"
                      isCollapsed={isCollapsed}
                      isBuild={isBuild}
                      selected={isBuild && selectedWelcome}
                      welcomeConfig={welcomeConfig}
                      onSelectWelcome={selectWelcome}
                      onJumpToWelcome={jumpToWelcome}
                    />
                  );
                }
                if (item.kind === 'results') {
                  return (
                    <ResultsItem
                      key="results"
                      isCollapsed={isCollapsed}
                      isResults={activeTab === 'results'}
                      onSelectResults={() => useEditorStore.getState().setActiveTab('results')}
                    />
                  );
                }
                const question = item.question;
                const questionNumber =
                  items.slice(0, idx).filter(it => it.kind === 'question').length + 1;
                // Calculate the question index (sequential: 0, 1, 2, ...)
                // This directly maps to the questions array index
                const questionIndex = items
                  .slice(0, idx)
                  .filter(it => it.kind === 'question').length;
                return (
                  <QuestionItem
                    key={question.id}
                    isCollapsed={isCollapsed}
                    isBuild={isBuild}
                    isDesign={isDesign}
                    selected={(isBuild || isDesign) && selectedQuestionId === question.id}
                    question={question}
                    questionNumber={questionNumber}
                    questionIndex={questionIndex}
                    onSelectQuestion={() => selectQuestion(question.id)}
                    onJumpToBuildQuestion={() => jumpToBuildQuestion(question.id)}
                    onDeleteQuestion={() => handleDelete(question.id)}
                    moveQuestion={moveQuestion}
                    itemType={ITEM_TYPE}
                  />
                );
              })}
            </AnimatePresence>
          </div>
          <div className="relative border-t border-gray-100 p-2">
            <div className="flex gap-1">
              <Tooltip delayDuration={300}>
                <TooltipTrigger asChild={true}>
                  <button
                    type="button"
                    aria-label={isCollapsed ? 'Expand questions panel' : 'Collapse questions panel'}
                    aria-pressed={isCollapsed}
                    onClick={handleToggle}
                    disabled={isWorkbenchOpen}
                    className={`border-input mx-auto rounded-md border px-1.5 ${
                      isWorkbenchOpen ? 'cursor-not-allowed opacity-50' : 'hover:bg-accent'
                    }`}
                  >
                    {isCollapsed ? (
                      <ChevronRight className="h-6 w-4" />
                    ) : (
                      <ChevronLeft className="h-4 w-5" />
                    )}
                  </button>
                </TooltipTrigger>
                <TooltipContent side="right" className="border-border bg-muted border">
                  <div className="flex flex-col gap-1">
                    <kbd className="text-primary bg-transparent px-1.5 py-0.5 font-mono text-xs">
                      {getOS() === 'macOS' ? '⌘' : 'Ctrl'} + B
                    </kbd>
                    {isWorkbenchOpen && (
                      <p className="text-muted-foreground text-xs">
                        The question list is minimized when the AI workbench is open
                      </p>
                    )}
                  </div>
                </TooltipContent>
              </Tooltip>
              {!isCollapsed && (
                <div className="min-w-0 flex-1">
                  <AddQuestionMenu onAdd={handleAdd} />
                </div>
              )}
            </div>
          </div>
        </Card>
      </DndProvider>
    </TooltipProvider>
  );
}
