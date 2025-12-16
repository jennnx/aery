import { Card } from '@aery/ui/components/card';
import { useEditorStore } from '@/feature/quizzes/editor/hooks/use-editor-store';
import { useSelectedQuestion } from '@/feature/quizzes/editor/hooks/use-quiz-draft-store';
import { BuildCanvas } from '../build/build-canvas';
import { WelcomeCanvas } from '../build/welcome-canvas';
import DesignCanvas from '../design/design-canvas';
import LeadsCanvas from '../leads/leads-canvas';
import ResultsCanvas from '../results/results-canvas';
import ShareCanvas from '../share/share-canvas';

export default function Canvas() {
  const activeTab = useEditorStore(s => s.activeTab);
  const selected = useSelectedQuestion();
  const selectedWelcome = useEditorStore(s => s.selectedWelcome);
  const isLeads = activeTab === 'leads';
  const isDesign = activeTab === 'design';
  const isResults = activeTab === 'results';
  const isShare = activeTab === 'share';

  return (
    <Card className="flex min-h-0 flex-1 flex-col overflow-y-auto border-0 bg-white/95 shadow-lg backdrop-blur">
      <div className="flex flex-1 items-start py-6 md:py-12">
        {isShare ? (
          <ShareCanvas />
        ) : isLeads ? (
          <LeadsCanvas />
        ) : isDesign ? (
          <DesignCanvas />
        ) : isResults ? (
          <ResultsCanvas />
        ) : selectedWelcome ? (
          <WelcomeCanvas key="welcome" />
        ) : selected ? (
          <BuildCanvas
            // Prevent stale state when switching questions
            key={selected.question.id}
            question={selected.question}
            index={selected.index}
          />
        ) : (
          <div className="px-8 text-sm text-gray-500">Select a question to preview.</div>
        )}
      </div>
    </Card>
  );
}
