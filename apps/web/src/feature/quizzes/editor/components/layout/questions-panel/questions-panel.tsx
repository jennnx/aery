import { Card } from '@aery/ui/components/card';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { Question } from '@aery/types';
import { useMemo, useState } from 'react';
import { useQuizDraftStore } from '@/feature/quizzes/editor/hooks/use-quiz-draft-store';
import { useEditorStore } from '@/feature/quizzes/editor/hooks/use-editor-store';
import { getWelcomeConfig } from '@/lib/quiz-welcome-utils';
import { AnimatePresence } from '@aery/ui/lib/motion';
import AddQuestionMenu from './add-question-menu.tsx';
import WelcomeItem from './welcome-item.tsx';
import ResultsItem from './results-item.tsx';
import QuestionItem from './question-item.tsx';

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
                  onSelectResults={() =>
                    useEditorStore.getState().setActiveTab('results')
                  }
                />
              );
            }
            const question = item.question;
            const questionNumber =
              items.slice(0, idx).filter(it => it.kind === 'question').length +
              1;
            return (
              <QuestionItem
                key={question.id}
                isCollapsed={isCollapsed}
                isBuild={isBuild}
                selected={isBuild && selectedQuestionId === question.id}
                question={question}
                questionNumber={questionNumber}
                onSelectQuestion={() => selectQuestion(question.id)}
                onJumpToBuildQuestion={() => jumpToBuildQuestion(question.id)}
              />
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
