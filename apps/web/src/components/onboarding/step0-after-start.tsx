import StepTitle from "@/components/onboarding/common/step-title";
import ProfilingStatus from "@/components/onboarding/common/profiling-status";

type Props = {
  state: "idle" | "running" | "success" | "error";
  step: "classifying" | "researching" | "summarizing" | null;
  summary?: string | null;
  onAbort?: () => void | Promise<void>;
  isAborting?: boolean;
};

export default function Step0AfterStart({
  state,
  step,
  summary,
  onAbort,
  isAborting = false,
}: Props) {
  return (
    <>
      <StepTitle html="We finished profiling your business" />
      <div className="space-y-3 mb-8">
        <ProfilingStatus
          state={state}
          step={step}
          summary={summary ?? undefined}
          onAbort={onAbort}
          abortBusy={isAborting}
        />
      </div>
    </>
  );
}
