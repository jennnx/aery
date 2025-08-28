import { Card } from "@aery/ui/components/card";
import { Label } from "@aery/ui/components/label";
import { Input } from "@aery/ui/components/input";
import { Button } from "@aery/ui/components/button";
import { useSelectedQuestion } from "@/hooks/use-quiz-draft-store";

export default function PreviewPanel() {
  const question = useSelectedQuestion();
  return (
    <Card className="flex-1 bg-white/95 backdrop-blur shadow-lg border-0 flex flex-col">
      <div className="flex-1 p-6 flex items-center justify-center">
        {question && (
          <div className="w-full max-w-md">
            <div className="mb-6">
              <Label className="text-lg mb-4 block">
                {question.prompt?.trim() ? question.prompt : "Untitled question"}
                {question.required && (
                  <span className="text-red-500 ml-1">*</span>
                )}
              </Label>

              {question.type === "single" && "options" in question && (
                <div className="space-y-3">
                  {question.options.map((option) => (
                    <div
                      key={option.id}
                      className="flex items-center space-x-3"
                    >
                      <div className="w-4 h-4 border-2 border-gray-300 rounded-full" />
                      <span>{option.label}</span>
                    </div>
                  ))}
                </div>
              )}

              {question.type === "likert" && "validation" in question && (
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    {Array.from(
                      {
                        length:
                          question.validation.max - question.validation.min + 1,
                      },
                      (_, i) => question.validation.min + i,
                    ).map((value) => (
                      <div
                        key={value}
                        className="flex flex-col items-center gap-2"
                      >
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

              {question.type === "multi" && "options" in question && (
                <div className="space-y-3">
                  {question.options.map((option) => (
                    <div
                      key={option.id}
                      className="flex items-center space-x-3"
                    >
                      <div className="w-4 h-4 border-2 border-gray-300 rounded" />
                      <span>{option.label}</span>
                    </div>
                  ))}
                </div>
              )}

              {question.type === "shortText" && (
                <Input
                  type={question.subtype === "number" ? "number" : "text"}
                  placeholder={
                    question.subtype === "number"
                      ? "Enter a number..."
                      : "Enter your answer..."
                  }
                  className="w-full"
                />
              )}
            </div>

            <Button className="w-full">Continue</Button>
          </div>
        )}
      </div>
    </Card>
  );
}
