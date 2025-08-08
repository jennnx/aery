import StepTitle from "@/components/onboarding/common/step-title";
import { Input } from "@workspace/ui/components/input";
import { Textarea } from "@workspace/ui/components/textarea";
import { Label } from "@workspace/ui/components/label";
import { useEffect } from "react";
import type { StepData } from "@/types/onboarding.types";
import { useStepState } from "@/hooks/use-step-state";

type Props = {
  data: StepData;
  updateData: (newData: Partial<StepData>) => void;
  onValidation: (isValid: boolean) => void;
};

export default function Step3Eligibility({
  data,
  updateData,
  onValidation,
}: Props) {
  const [eligibilityTarget, setEligibilityTarget] = useStepState(
    "eligibilityTarget",
    data.eligibilityTarget,
    updateData,
  );
  const [eligibilityRules, setEligibilityRules] = useStepState(
    "eligibilityRules",
    data.eligibilityRules,
    updateData,
  );

  useEffect(() => {
    onValidation(!!(eligibilityTarget && eligibilityTarget.trim().length > 0));
  }, [eligibilityTarget, onValidation]);

  return (
    <>
      <StepTitle html="What are we <strong>determining eligibility</strong> for?" />
      <div className="space-y-2 mb-6">
        <Input
          value={eligibilityTarget ?? ""}
          onChange={(e) => setEligibilityTarget(e.target.value)}
          className="text-sm mb-2"
        />
        <div className="text-xs text-gray-500 text-left">
          Examples:
          <ul className="list-disc pl-4 mt-1 space-y-0.5">
            <li>Home‑loan prequalification</li>
            <li>Insurance/HSA reimbursement eligibility</li>
            <li>Clinical trial or program match</li>
            <li>Scholarship or grant eligibility</li>
          </ul>
        </div>
      </div>
      {(eligibilityTarget ?? "").trim().length > 0 && (
        <div className="space-y-2 text-l">
          <Label htmlFor="elig-rules" className="text-xs text-gray-600">
            Required criteria (optional)
          </Label>
          <div className="text-xs text-gray-500">Tip: Write one per line.</div>
          <Textarea
            id="elig-rules"
            placeholder={`e.g.,\n• US residents only\n• Age ≥ 18\n• Credit score ≥ 640\n• BMI ≥ 30 or ≥ 27 with comorbidities\n• No prior bankruptcies`}
            className="text-sm"
            rows={6}
            value={eligibilityRules ?? ""}
            onChange={(e) => setEligibilityRules(e.target.value)}
          />
        </div>
      )}
    </>
  );
}
