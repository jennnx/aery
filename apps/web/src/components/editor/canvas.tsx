import { Card } from '@aery/ui/components/card';
import { useEditorStore } from '@/hooks/use-editor-store';
import { useSelectedQuestion } from '@/hooks/use-quiz-draft-store';
import { BuildCanvas } from '@/components/editor/canvas/build-canvas';
import ResultsCanvas from '@/components/editor/canvas/results-canvas';
import DesignCanvas from './canvas/design-canvas';

export default function Canvas() {
  const activeTab = useEditorStore(s => s.activeTab);
  const selected = useSelectedQuestion();
  const isLeads = activeTab === 'leads';
  const isDesign = activeTab === 'design';
  const isResults = activeTab === 'results';

  return (
    <Card className="flex flex-1 flex-col border-0 bg-white/95 shadow-lg backdrop-blur">
      <div className="flex flex-1 items-start overflow-auto p-6 md:py-12">
        {isLeads ? (
          <div className="text-sm text-gray-500">
            Lead collection happens automatically during chat.
          </div>
        ) : isDesign ? (
          <DesignCanvas />
        ) : isResults ? (
          <ResultsCanvas />
        ) : selected ? (
          <BuildCanvas
            // Prevent stale state when switching questions
            key={selected.question.id}
            question={selected.question}
            index={selected.index}
          />
        ) : (
          <div className="text-sm text-gray-500">
            Select a question to preview.
          </div>
        )}
      </div>
    </Card>
  );
}
