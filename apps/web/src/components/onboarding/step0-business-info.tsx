import { useCallback, useEffect, useMemo, useState } from "react";
import Step0BeforeStart from "@/components/onboarding/step0-before-start";
import Step0AfterStart from "@/components/onboarding/step0-after-start";
import { toast } from "@aery/ui/components/sonner";
import type { StepData } from "@/types/onboarding.types";
import { useStepState } from "@/hooks/use-step-state";
import { useMutation, useQuery } from "convex/react";
import { api } from "@aery/backend/_generated/api";

type Props = {
  data: StepData;
  updateData: (newData: Partial<StepData>) => void;
  onValidation: (isValid: boolean) => void;
  onStarted: () => void;
};

// Helpers
const normalizeUrl = (raw: string): string => {
  const val = raw.trim();
  if (!val) return "";
  if (/^https?:\/\//i.test(val)) return val;
  return `https://${val}`;
};

const isValidUrl = (raw: string): boolean => {
  const candidate = normalizeUrl(raw);
  try {
    new URL(candidate);
    return true;
  } catch {
    return false;
  }
};

export default function Step0BusinessInfo({
  data,
  updateData,
  onValidation,
  onStarted,
}: Props) {
  const [businessName, setBusinessName] = useStepState(
    "businessName",
    data.businessName ?? "",
    updateData,
  );
  const [websiteUrl, setWebsiteUrl] = useStepState(
    "websiteUrl",
    data.websiteUrl ?? "",
    updateData,
  );
  const [optimisticStarted, setOptimisticStarted] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const [isAborting, setIsAborting] = useState(false);

  const createBusinessProfile = useMutation(
    api.businessProfiles.mutations.createBusinessProfile,
  );
  const abortProfiling = useMutation(
    api.businessProfiles.mutations.abortProfiling,
  );
  const profiling = useQuery(
    api.businessProfiles.queries.getProfilingStatus,
    {},
  );
  const profilingState = profiling?.profilingState;
  const profilingStep = profiling?.profilingStep ?? null;
  const profilingSummary = profiling?.summary ?? null;

  const isValid = useMemo(() => {
    return (
      typeof businessName === "string" &&
      businessName.trim().length > 1 &&
      typeof websiteUrl === "string" &&
      isValidUrl(websiteUrl)
    );
  }, [businessName, websiteUrl]);

  const serverActive =
    profilingState === "running" ||
    profilingState === "success" ||
    profilingState === "error";
  const canContinue = optimisticStarted || serverActive;

  useEffect(() => {
    // Disable the global Continue until research has started or a profile exists
    onValidation(canContinue);
  }, [canContinue, onValidation]);

  const handleStartResearch = useCallback(async () => {
    if (!isValid) return;
    try {
      if (isStarting) return;
      setIsStarting(true);
      setOptimisticStarted(true);
      const id = await createBusinessProfile({
        name: (businessName ?? "").trim(),
        websiteUrl: normalizeUrl(websiteUrl ?? ""),
        startProfiling: true,
      });
      updateData({ businessProfileId: id });
      toast.success("Research started. We'll keep working in the background.");
      onStarted();
    } catch {
      setOptimisticStarted(false);
      toast.error("Failed to start research. Please try again.");
    } finally {
      setIsStarting(false);
    }
  }, [
    isValid,
    createBusinessProfile,
    businessName,
    websiteUrl,
    updateData,
    onStarted,
    isStarting,
  ]);

  useEffect(() => {
    // If server reports a running or completed job, attach and hide form
    if (
      profiling?.profileId &&
      data.businessProfileId !== profiling.profileId
    ) {
      updateData({ businessProfileId: profiling.profileId });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profiling, data.businessProfileId]);

  // If profiling is running or completed, show status instead of form
  if (optimisticStarted || serverActive) {
    return (
      <Step0AfterStart
        state={
          (profilingState ?? (optimisticStarted ? "running" : "idle")) as
            | "idle"
            | "running"
            | "success"
            | "error"
        }
        step={
          profilingStep as "classifying" | "researching" | "summarizing" | null
        }
        summary={profilingSummary}
        onAbort={async () => {
          if (!profiling?.profileId) return;
          try {
            setIsAborting(true);
            await abortProfiling({ businessProfileId: profiling.profileId });
            toast.info("Profiling canceled");
            setOptimisticStarted(false);
          } catch (error) {
            console.error(error);
            toast.error("Failed to cancel profiling. Please try again.");
          } finally {
            setIsAborting(false);
          }
        }}
        isAborting={isAborting}
      />
    );
  }

  return (
    <Step0BeforeStart
      businessName={businessName ?? ""}
      websiteUrl={websiteUrl ?? ""}
      setBusinessName={setBusinessName}
      setWebsiteUrl={setWebsiteUrl}
      isValid={isValid}
      onStart={handleStartResearch}
      isStarting={isStarting}
    />
  );
}
