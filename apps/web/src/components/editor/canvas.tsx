import { Card } from '@aery/ui/components/card';
import { useEditorStore } from '@/hooks/use-editor-store';
import { useSelectedQuestion } from '@/hooks/use-quiz-draft-store';
import { BuildCanvas } from '@/components/editor/canvas/build-canvas';
import ResultsCanvas from '@/components/editor/canvas/results-canvas';
import DesignCanvas from './canvas/design-canvas';
import LeadsCanvas from '@/components/editor/canvas/leads-canvas';
import { WelcomeCanvas } from '@/components/editor/canvas/welcome-canvas';

export default function Canvas() {
  const activeTab = useEditorStore(s => s.activeTab);
  const selected = useSelectedQuestion();
  const selectedWelcome = useEditorStore(s => s.selectedWelcome);
  const isLeads = activeTab === 'leads';
  const isDesign = activeTab === 'design';
  const isResults = activeTab === 'results';

  return (
    <Card className="flex flex-1 flex-col border-0 bg-white/95 shadow-lg backdrop-blur">
      <div className="flex flex-1 items-start overflow-hidden py-6 md:py-12">
        {isLeads ? (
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
          <div className="px-8 text-sm text-gray-500">
            Select a question to preview.
          </div>
        )}
      </div>
    </Card>
  );
}
