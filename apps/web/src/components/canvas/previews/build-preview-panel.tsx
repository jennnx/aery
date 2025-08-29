import { Label } from "@aery/ui/components/label";
import { Input } from "@aery/ui/components/input";
import { Button } from "@aery/ui/components/button";
import type { Question } from "@aery/types";

export default function BuildPreviewPanel({
  question,
}: {
  question: Question;
}) {
  const q = question;
  const isShortText = q.type === "shortText";
  const isSingle = q.type === "single" && "options" in q;
  const isMulti = q.type === "multi" && "options" in q;
  const isLikert = q.type === "likert" && "validation" in q;
  return (
    <div className="w-full max-w-md">
      <div className="mb-6">
        <Label className="text-lg mb-4 block">
          {q.prompt?.trim() ? q.prompt : "Untitled question"}
          {q.required && <span className="text-red-500 ml-1">*</span>}
        </Label>

        {isSingle && (
          <div className="space-y-3">
            {(q as Extract<Question, { type: "single" }>).options.map(
              (option) => (
                <div key={option.id} className="flex items-center space-x-3">
                  <div className="w-4 h-4 border-2 border-gray-300 rounded-full" />
                  <span>{option.label}</span>
                </div>
              ),
            )}
          </div>
        )}

        {isLikert && (
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              {(() => {
                const likert = q as Extract<Question, { type: "likert" }>;
                const rawMin =
                  (likert.validation as { min?: number })?.min ?? 1;
                const rawMax =
                  (likert.validation as { max?: number })?.max ?? 5;
                const start = Math.min(rawMin, rawMax);
                const end = Math.max(rawMin, rawMax);
                const count = Math.max(0, end - start + 1);
                return Array.from({ length: count }, (_, i) => start + i);
              })().map((value) => (
                <div key={value} className="flex flex-col items-center gap-2">
                  <div className="w-8 h-8 border-2 border-gray-300 rounded-full flex items-center justify-center">
                    <span className="text-sm">{value}</span>
                  </div>
                </div>
              ))}
            </div>
            <div className="flex justify-between text-xs text-gray-500 mt-2">
              <span>Strongly Disagree</span>
              <span>Strongly Agree</span>
            </div>
          </div>
        )}

        {isMulti && (
          <div className="space-y-3">
            {(q as Extract<Question, { type: "multi" }>).options.map(
              (option) => (
                <div key={option.id} className="flex items-center space-x-3">
                  <div className="w-4 h-4 border-2 border-gray-300 rounded" />
                  <span>{option.label}</span>
                </div>
              ),
            )}
          </div>
        )}

        {isShortText && (
          <Input
            type={
              (q as Extract<Question, { type: "shortText" }>).subtype ===
              "number"
                ? "number"
                : "text"
            }
            placeholder={
              (q as Extract<Question, { type: "shortText" }>).subtype ===
              "number"
                ? "Enter a number..."
                : "Enter your answer..."
            }
            className="w-full"
            readOnly
            aria-readonly="true"
          />
        )}
      </div>

      <Button className="w-full" disabled aria-disabled="true">
        Continue
      </Button>
    </div>
  );
}
