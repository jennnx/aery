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
  if (q.type === "likert") return "Likert Scale";
  if (q.type === "shortText") return q.subtype === "number" ? "Number" : "Text";
  return "Unknown";
}

export default function QuestionsPanel() {
  const draft = useQuizDraftStore(s => s.draft);
  const addQuestion = useQuizDraftStore(s => s.addQuestion);
  const selectQuestion = useCanvasStore(s => s.selectQuestion);
  const selectedQuestionId = useCanvasStore(s => s.selectedQuestionId);
  const questions: Array<Question> = useMemo(() => draft?.Q ?? [], [draft]);

  const handleAdd = (type: "single" | "multi" | "likert" | "shortText") => {
    const id = addQuestion(type);
    if (id) selectQuestion(id);
  };

  return (
    <Card className="w-80 bg-white/95 backdrop-blur shadow-lg border-0 flex flex-col relative z-10">
      <div className="flex-1 overflow-y-auto p-2">
        {questions.map((question, index) => (
          <div
            key={question.id}
            className={`group flex items-center gap-2 p-3 rounded-lg mb-2 cursor-pointer transition-colors ${
              selectedQuestionId === question.id
                ? "bg-blue-50 border border-blue-200"
                : "hover:bg-gray-50"
            }`}
            onClick={() => selectQuestion(question.id)}
          >
            <GripVertical className="h-4 w-4 text-gray-400" />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xs font-medium text-gray-500">
                  Q{index + 1}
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
        ))}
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
                  Likert Scale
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
