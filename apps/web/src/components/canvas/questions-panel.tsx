import { Card } from "@aery/ui/components/card";
import Menu from "@aery/ui/components/dropdown-menu";
import { Badge } from "@aery/ui/components/badge";
import {
  Circle,
  BarChart3,
  Type,
  Hash,
  GripVertical,
  CheckSquare,
} from "lucide-react";
import type { Question } from "@aery/types";
import { useMemo } from "react";
import { useQuizDraftStore } from "@/hooks/use-quiz-draft-store";
import { useCanvasStore } from "@/hooks/use-canvas-store";

function getQuestionTypeIcon(q: Question) {
  if (q.type === "single") return <Circle className="h-3 w-3" />;
  if (q.type === "multi") return <CheckSquare className="h-3 w-3" />;
  if (q.type === "likert") return <BarChart3 className="h-3 w-3" />;
  if (q.type === "shortText")
    return q.subtype === "number" ? (
      <Hash className="h-3 w-3" />
    ) : (
      <Type className="h-3 w-3" />
    );
  return <Circle className="h-3 w-3" />;
}

function getQuestionTypeLabel(q: Question) {
  if (q.type === "single") return "Single Choice";
  if (q.type === "multi") return "Multi Select";
  if (q.type === "likert") return "Number Scale";
  if (q.type === "shortText") return q.subtype === "number" ? "Number" : "Text";
  return "Unknown";
}

export default function QuestionsPanel() {
  const draft = useQuizDraftStore((s) => s.draft);
  const addQuestion = useQuizDraftStore((s) => s.addQuestion);
  const selectQuestion = useCanvasStore((s) => s.selectQuestion);
  const jumpToBuildQuestion = useCanvasStore((s) => s.jumpToBuildQuestion);
  const jumpToLeads = useCanvasStore((s) => s.jumpToLeads);
  const selectedQuestionId = useCanvasStore((s) => s.selectedQuestionId);
  const activeTab = useCanvasStore((s) => s.activeTab);
  const isLeads = activeTab === "leads";
  const leadGate = draft?.C?.leadGate;
  const questions: Array<Question> = useMemo(() => draft?.Q ?? [], [draft]);

  type Item = { kind: "question"; question: Question } | { kind: "lead" };
  const items: Array<Item> = useMemo(() => {
    const arr: Array<Item> = questions.map((q) => ({
      kind: "question",
      question: q,
    }));
    {
      const idxRaw = leadGate?.leadGateShowBeforeIndex ?? null;
      const insertAt =
        idxRaw === null
          ? arr.length
          : Math.max(0, Math.min(arr.length, Number(idxRaw)));
      arr.splice(insertAt, 0, { kind: "lead" });
    }
    return arr;
  }, [questions, leadGate?.leadGateShowBeforeIndex]);

  const handleAdd = (type: "single" | "multi" | "likert" | "shortText") => {
    const id = addQuestion(type);
    if (id) selectQuestion(id);
  };

  return (
    <Card className="w-80 bg-white/95 backdrop-blur shadow-lg border-0 flex flex-col relative z-10">
      <div className="flex-1 overflow-y-auto p-2">
        {items.map((item, idx) => {
          if (item.kind === "lead") {
            return (
              <div
                key="lead-gate"
                className={`group flex items-center gap-2 p-3 rounded-lg mb-2 transition-colors ${
                  isLeads
                    ? "bg-pink-50 border border-pink-200"
                    : "bg-white hover:bg-gray-50"
                }`}
                onClick={() => {
                  if (!isLeads) jumpToLeads();
                }}
              >
                <GripVertical className="h-4 w-4 text-gray-400" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-medium text-gray-500">
                      Lead Capture
                    </span>
                    {leadGate?.enabled ? null : (
                      <Badge variant="outline" className="text-xs">
                        Disabled
                      </Badge>
                    )}
                  </div>
                  <p className="text-sm truncate text-gray-700">
                    Lead gate will appear here
                  </p>
                </div>
              </div>
            );
          }
          const question = item.question;
          const questionNumber =
            items.slice(0, idx).filter((it) => it.kind === "question").length +
            1;
          const selected = !isLeads && selectedQuestionId === question.id;
          return (
            <div
              key={question.id}
              className={`group flex items-center gap-2 p-3 rounded-lg mb-2 ${
                selected
                  ? "bg-blue-50 border border-blue-200"
                  : "hover:bg-gray-50"
              } ${isLeads ? "cursor-default" : "cursor-pointer"}`}
              onClick={() => {
                if (isLeads) {
                  // Jump to Build tab focused on this question
                  jumpToBuildQuestion(question.id);
                } else {
                  selectQuestion(question.id);
                }
              }}
            >
              <GripVertical className="h-4 w-4 text-gray-400" />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-xs font-medium text-gray-500">
                    Q{questionNumber}
                  </span>
                  {!question.required && (
                    <Badge variant="outline" className="text-xs">
                      Optional
                    </Badge>
                  )}
                </div>
                <p className="text-sm truncate">
                  {question.prompt?.trim()
                    ? question.prompt
                    : "Untitled question"}
                </p>
                <div className="flex items-center gap-1 mt-1">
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
      <div className="p-2 border-t border-gray-100 relative">
        <Menu.Root>
          <Menu.Trigger className="inline-flex items-center justify-center whitespace-nowrap rounded-md border border-input bg-background px-3 py-2 text-sm font-medium ring-offset-background transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 w-full gap-2">
            Add Question
          </Menu.Trigger>
          <Menu.Portal>
            <Menu.Positioner
              className="outline-none z-50 w-[var(--anchor-width)]"
              side="top"
              align="center"
              positionMethod="fixed"
              sideOffset={8}
            >
              <Menu.Popup>
                <Menu.Item onClick={() => handleAdd("single")}>
                  Single Choice
                </Menu.Item>
                <Menu.Item onClick={() => handleAdd("multi")}>
                  Multi Select
                </Menu.Item>
                <Menu.Item onClick={() => handleAdd("likert")}>
                  Number Scale
                </Menu.Item>
                <Menu.Item onClick={() => handleAdd("shortText")}>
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
