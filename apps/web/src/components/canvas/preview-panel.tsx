import { Card } from "@aery/ui/components/card";
import { useCanvasStore } from "@/hooks/use-canvas-store";
import {
  useQuizDraftStore,
  useSelectedQuestion,
} from "@/hooks/use-quiz-draft-store";
import BuildPreviewPanel from "@/components/canvas/previews/build-preview-panel";
import LeadPreviewPanel from "@/components/canvas/previews/lead-preview-panel";
import LogicPreviewPanel from "@/components/canvas/previews/logic-preview-panel";

export default function PreviewPanel() {
  const activeTab = useCanvasStore((s) => s.activeTab);
  const leadGate = useQuizDraftStore((s) => s.draft?.C?.leadGate);
  const question = useSelectedQuestion();
  const isLeads = activeTab === "leads";
  const isLogic = activeTab === "logic";
  const leadEnabled = Boolean(leadGate?.enabled);

  return (
    <Card
      className={`flex-1 backdrop-blur shadow-lg border-0 flex flex-col ${isLeads && !leadEnabled ? "bg-gray-50" : "bg-white/95"}`}
    >
      <div className="flex items-center justify-between p-3">
        <div className="text-sm font-medium text-gray-600">
          {isLeads
            ? "Leads Preview"
            : isLogic
              ? "Logic Preview"
              : "Question Preview"}
        </div>
        {isLeads && !leadEnabled ? (
          <div className="text-xs text-gray-500">
            Enable lead collection in the settings panel on the right
          </div>
        ) : null}
      </div>
      <div className="flex-1 p-6 flex items-center justify-center">
        {isLeads ? (
          <LeadPreviewPanel disabled={!leadEnabled} />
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
