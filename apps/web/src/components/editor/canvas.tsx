import { Card } from '@aery/ui/components/card';
import { useEditorStore } from '@/hooks/use-editor-store';
import { useSelectedQuestion } from '@/hooks/use-quiz-draft-store';
import { BuildCanvas } from '@/components/editor/canvas/build-canvas';
import LogicCanvas from '@/components/editor/canvas/logic-canvas';

export default function Canvas() {
  const activeTab = useEditorStore(s => s.activeTab);
  const question = useSelectedQuestion();
  const isLeads = activeTab === 'leads';
  const isLogic = activeTab === 'logic';

  return (
    <Card className="flex flex-1 flex-col border-0 bg-white/95 shadow-lg backdrop-blur">
      <div className="flex items-center justify-between p-3">
        <div className="text-sm font-medium text-gray-600">
          {isLeads ? 'Leads' : isLogic ? 'Logic' : 'Question Preview'}
        </div>
      </div>
      <div className="flex flex-1 items-center justify-center p-6">
        {isLeads ? (
          <div className="text-sm text-gray-500">
            Lead collection happens automatically during chat.
          </div>
        ) : isLogic ? (
          <LogicCanvas />
        ) : question ? (
          <BuildCanvas question={question} />
        ) : (
          <div className="text-sm text-gray-500">
            Select a question to preview.
          </div>
        )}
      </div>
    </Card>
  );
}
