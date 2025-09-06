import { Card } from '@aery/ui/components/card';
import { useCanvasStore } from '@/hooks/use-canvas-store';
import { useSelectedQuestion } from '@/hooks/use-quiz-draft-store';
import BuildPreviewPanel from '@/components/canvas/previews/build-preview-panel';
import LogicPreviewPanel from '@/components/canvas/previews/logic-preview-panel';

export default function PreviewPanel() {
  const activeTab = useCanvasStore(s => s.activeTab);
  const question = useSelectedQuestion();
  const isLeads = activeTab === 'leads';
  const isLogic = activeTab === 'logic';

  return (
    <Card className="flex flex-1 flex-col border-0 bg-white/95 shadow-lg backdrop-blur">
      <div className="flex items-center justify-between p-3">
        <div className="text-sm font-medium text-gray-600">
          {isLeads
            ? 'Leads Preview'
            : isLogic
              ? 'Logic Preview'
              : 'Question Preview'}
        </div>
      </div>
      <div className="flex flex-1 items-center justify-center p-6">
        {isLeads ? (
          <div className="text-sm text-gray-500">
            Lead collection happens automatically during chat.
          </div>
        ) : isLogic ? (
          <LogicPreviewPanel />
        ) : question ? (
          <BuildPreviewPanel question={question} />
        ) : (
          <div className="text-sm text-gray-500">
            Select a question to preview.
          </div>
        )}
      </div>
    </Card>
  );
}
