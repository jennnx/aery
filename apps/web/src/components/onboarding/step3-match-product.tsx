import { useEffect, useMemo, useRef, useState } from "react";
import StepTitle from "@/components/onboarding/common/step-title";
import KeyboardTip from "@/components/onboarding/common/keyboard-tip";
import { Textarea } from "@workspace/ui/components/textarea";
import type { StepData } from "@/types/onboarding.types";
import { useStepState } from "@/hooks/use-step-state";
import { useKeyboardNavigation } from "@/hooks/use-keyboard-navigation";

type Props = {
  data: StepData;
  updateData: (newData: Partial<StepData>) => void;
  onValidation: (isValid: boolean) => void;
};

export default function Step3MatchProduct({
  data,
  updateData,
  onValidation,
}: Props) {
  const [matchMode, setMatchMode] = useStepState(
    "matchMode",
    data.matchMode ?? "auto",
    updateData,
  );
  const [matchItems, setMatchItems] = useStepState(
    "matchItems",
    data.matchItems ?? [],
    updateData,
  );

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const initialMatchInput = useMemo(() => {
    const list = (matchItems ?? []) as Array<
      string | { name?: string; url?: string }
    >;
    return list
      .map((item) =>
        typeof item === "string" ? item : (item.url ?? item.name ?? ""),
      )
      .filter(Boolean)
      .join("\n");
  }, [matchItems]);
  const [matchInput, setMatchInput] = useState<string>(initialMatchInput);
  const [customTouched, setCustomTouched] = useState<boolean>(false);

  const parsedCustomItems = useMemo(() => {
    const lines = matchInput
      .replace(/\\n/g, "\n")
      .replace(/\\r/g, "")
      .split(/\n+/)
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 10);
    return lines
      .map((line) => {
        const looksLikeUrl = /^(https?:\/\/|www\.)/i.test(line);
        if (looksLikeUrl) {
          return { name: "", url: line } as { name: string; url?: string };
        }
        if (line.length >= 2) {
          return { name: line } as { name: string; url?: string };
        }
        return { name: "" } as { name: string; url?: string };
      })
      .filter(
        (it) =>
          (it.url && it.url.length >= 2) ||
          (it.name && it.name.trim().length >= 2),
      );
  }, [matchInput]);

  useEffect(() => {
    setMatchItems(parsedCustomItems);
  }, [parsedCustomItems, setMatchItems]);

  useEffect(() => {
    if (textareaRef.current) {
      const el = textareaRef.current;
      el.style.height = "auto";
      el.style.height = `${el.scrollHeight}px`;
    }
  }, [matchInput]);

  useEffect(() => {
    const valid =
      matchMode === "auto" ||
      (matchMode === "custom" && parsedCustomItems.length > 0);
    onValidation(valid);
  }, [matchMode, parsedCustomItems, onValidation]);

  useKeyboardNavigation({
    options: ["auto", "custom"],
    selected: matchMode,
    setSelected: setMatchMode as (val: "auto" | "custom") => void,
    onEnter: () => {},
  });

  return (
    <>
      <StepTitle html="How should we <strong>pick items</strong>?" />
      <div className="space-y-3 mb-6">
        <div
          className={`p-3 border rounded-lg cursor-pointer ${matchMode === "auto" ? "border-gray-900 bg-gray-50" : "hover:border-gray-400"}`}
          onClick={() => setMatchMode("auto")}
          role="radio"
          aria-checked={matchMode === "auto"}
          tabIndex={0}
        >
          <div className="text-sm text-gray-900">
            Do it for me (recommended)
          </div>
          <div className="text-xs text-gray-500">
            We’ll select sensible products/plans from your site
          </div>
        </div>
        <div
          className={`p-3 border rounded-lg cursor-pointer ${matchMode === "custom" ? "border-gray-900 bg-gray-50" : "hover:border-gray-400"}`}
          onClick={() => setMatchMode("custom")}
          role="radio"
          aria-checked={matchMode === "custom"}
          tabIndex={0}
        >
          <div className="text-sm text-gray-900">I’ll provide my list</div>
          <div className="text-xs text-gray-500">
            Paste names or URLs (one per line). Up to 10.
          </div>
        </div>
      </div>

      {matchMode === "custom" && (
        <div className="space-y-2">
          <KeyboardTip text="Type one per line. Use a product URL if applicable; otherwise enter the plan/product name." />
          <Textarea
            ref={textareaRef}
            className="text-sm"
            value={matchInput}
            onChange={(e) => setMatchInput(e.target.value)}
            onBlur={() => setCustomTouched(true)}
            rows={3}
          />
          {customTouched &&
            parsedCustomItems.filter(
              (it) =>
                (it.url && it.url.length >= 2) ||
                (it.name && it.name.trim().length >= 2),
            ).length === 0 && (
              <div className="text-xs text-red-600">
                Enter at least one item or URL.
              </div>
            )}
          <div className="text-xs text-gray-500">
            {parsedCustomItems.length}/10 items
          </div>
        </div>
      )}
    </>
  );
}
