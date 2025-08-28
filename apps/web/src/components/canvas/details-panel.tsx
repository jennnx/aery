import React from "react";
import { Card } from "@aery/ui/components/card";
import { Label } from "@aery/ui/components/label";
import { Input } from "@aery/ui/components/input";
import { Checkbox } from "@aery/ui/components/checkbox";
// Select UI temporarily unused while actions are not implemented
import type { Question } from "@aery/types";
import SingleSettings from "./details/single-settings";
import MultiSettings from "./details/multi-settings";
import ShortTextSettings from "./details/short-text-settings";
import LikertSettings from "./details/likert-settings";
import {
  useQuizDraftStore,
  useSelectedQuestion,
} from "@/hooks/use-quiz-draft-store";

function EmptyState() {
  return (
    <div className="text-sm text-gray-500">
      Select a question to edit its settings.
    </div>
  );
}

function CommonQuestionSettings({ question }: { question: Question }) {
  const updatePrompt = useQuizDraftStore(s => s.updatePrompt);
  const setOptional = useQuizDraftStore(s => s.setOptional);

  // Note: type switching UI and actions are intentionally omitted for now

  return (
    <div className="space-y-3">
      <div className="text-xs font-semibold text-gray-500">
        Question Settings
      </div>

      {/* <div>
        <Label className="text-sm font-medium mb-1 block">Question Type</Label>
        <Select
          value={currentTypeValue}
          onValueChange={(val: TypeValue) => convertTo(val)}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="multiple-choice">Multiple Choice</SelectItem>
            <SelectItem value="short-text">Short Text</SelectItem>
            <SelectItem value="number">Number</SelectItem>
            <SelectItem value="number-scale">Number Scale</SelectItem>
          </SelectContent>
        </Select>
      </div> */}

      <div>
        <Label className="text-sm font-medium mb-1 block">Question text</Label>
        <Input
          className="w-full"
          value={question.prompt}
          onChange={e => updatePrompt(question.id, e.target.value)}
        />
      </div>

      <div className="flex items-center gap-2">
        <Checkbox
          checked={!question.required}
          onCheckedChange={checked =>
            setOptional(question.id, Boolean(checked))
          }
          id={`optional-${question.id}`}
        />
        <Label
          htmlFor={`optional-${question.id}`}
          className="text-sm font-medium"
        >
          Optional
        </Label>
      </div>
    </div>
  );
}

function renderSettings(question: Question) {
  switch (question.type) {
    case "single":
      return <SingleSettings question={question} />;
    case "multi":
      return <MultiSettings question={question} />;
    case "likert":
      return <LikertSettings question={question} />;
    case "shortText":
      return <ShortTextSettings question={question} />;
    default:
      return null;
  }
}

export default function DetailsPanel() {
  const question = useSelectedQuestion();
  return (
    <Card className="w-96 bg-white/95 backdrop-blur shadow-lg border-0 p-4 overflow-y-auto">
      {!question ? (
        <EmptyState />
      ) : (
        <div className="space-y-4">
          <CommonQuestionSettings question={question} />
          {renderSettings(question)}
        </div>
      )}
    </Card>
  );
}
