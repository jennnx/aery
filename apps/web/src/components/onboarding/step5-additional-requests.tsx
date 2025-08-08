import { useCallback, useEffect } from "react";
import { Textarea } from "@workspace/ui/components/textarea";
import StepTitle from "@/components/onboarding/common/step-title";
import { useStepState } from "@/hooks/use-step-state";
import type { StepData } from "@/types/onboarding.types";

type Props = {
  data: StepData;
  updateData: (newData: Partial<StepData>) => void;
  onValidation: (isValid: boolean) => void;
};

export default function Step5AdditionalRequests({
  data,
  updateData,
  onValidation,
}: Props) {
  const [textInput, setTextInput] = useStepState(
    "additionalRequests",
    data.additionalRequests ?? "",
    updateData,
  );

  useEffect(() => {
    onValidation(true);
  }, [onValidation]);

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      setTextInput(e.target.value);
    },
    [setTextInput],
  );

  return (
    <>
      <StepTitle html="Any <strong>additional requests</strong>?" />
      <div className="mb-8">
        <Textarea
          placeholder="Tell us about any specific features, integrations, or requirements you have in mind..."
          value={textInput}
          onChange={handleChange}
          className="min-h-24 text-sm resize-none"
        />
      </div>
    </>
  );
}
