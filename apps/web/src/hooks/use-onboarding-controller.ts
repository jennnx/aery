import { useCallback, useEffect, useMemo, useState } from "react";
import type { StepData, StepMeta } from "../types/onboarding.types";

export function useOnboardingController(initial?: Partial<StepData>) {
  const [currentStep, setCurrentStep] = useState<number>(1);
  const [data, setData] = useState<StepData>({
    leadCollectionEnabled: true,
    leadCollectionOptional: false,
    leadFields: ["email"],
    customFields: [],
    ...(initial ?? {}),
  });
  const [isStepValid, setIsStepValid] = useState<boolean>(false);

  const steps: ReadonlyArray<StepMeta> = useMemo(
    () => [
      { id: 1, name: "Business", isOptional: false },
      { id: 2, name: "Quiz Idea", isOptional: false },
      { id: 3, name: "Primary Goal", isOptional: false },
      { id: 4, name: "Extra Details", isOptional: false },
      { id: 5, name: "Lead Collection", isOptional: false },
      { id: 6, name: "Additional Requests", isOptional: true },
    ],
    [],
  );

  const shouldSkipExtraDetails = useCallback(() => {
    const goal = data.primaryGoal;
    return goal === "generate-leads" || goal === "generate-buzz";
  }, [data.primaryGoal]);

  const visibleSteps = useMemo(() => {
    const base = Array.from(steps);
    return shouldSkipExtraDetails() ? base.filter((s) => s.id !== 4) : base;
  }, [steps, shouldSkipExtraDetails]);

  const updateData = useCallback((newData: Partial<StepData>) => {
    setData((prev) => ({ ...prev, ...newData }));
  }, []);

  // Sensible defaults for step 4
  useEffect(() => {
    const goal = data.primaryGoal;
    if (!goal) return;

    let leadCollectionEnabled = true;
    let leadCollectionOptional = false;
    let leadFields: Array<string> = ["email"];

    if (goal === "generate-leads") {
      leadCollectionEnabled = true;
      leadCollectionOptional = false;
      leadFields = ["email"]; // required email
    } else if (goal === "match-product") {
      leadCollectionEnabled = true;
      leadCollectionOptional = true; // optional
      leadFields = ["email"]; // just email
    } else if (goal === "generate-buzz") {
      leadCollectionEnabled = false; // off
      leadCollectionOptional = true;
      leadFields = [];
    } else if (goal === "determine-eligibility") {
      leadCollectionEnabled = true;
      leadCollectionOptional = false; // required
      leadFields = ["email", "firstName", "lastName"]; // email and name
    }

    setData((prev) => ({
      ...prev,
      leadCollectionEnabled,
      leadCollectionOptional,
      leadFields,
    }));
  }, [data.primaryGoal]);

  // Go to next step
  const handleContinue = useCallback(() => {
    if (currentStep < steps.length) {
      // Some goals (e.g. generate-leads) skip step 4
      if (currentStep === 3 && shouldSkipExtraDetails()) {
        setCurrentStep(5);
      } else {
        setCurrentStep(currentStep + 1);
      }
    }
  }, [currentStep, steps.length, shouldSkipExtraDetails]);

  // Go to previous step
  const handleBack = useCallback(() => {
    if (currentStep > 1) {
      // Some goals (e.g. generate-leads) skip step 4
      if (currentStep === 5 && shouldSkipExtraDetails()) {
        setCurrentStep(3);
      } else {
        setCurrentStep(currentStep - 1);
      }
    }
  }, [currentStep, shouldSkipExtraDetails]);

  // Validation required to set continue button enabled
  const onStepValidation = useCallback((isValid: boolean) => {
    setIsStepValid(isValid);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") {
        if (isStepValid && currentStep < steps.length) {
          handleContinue();
        }
      } else if (e.key === "ArrowLeft") {
        if (currentStep > 1) {
          handleBack();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isStepValid, currentStep, steps.length, handleContinue, handleBack]);

  useEffect(() => {
    if (currentStep === 4 && shouldSkipExtraDetails()) {
      setCurrentStep(5);
    }
  }, [currentStep, shouldSkipExtraDetails]);

  useEffect(() => {
    const stepInfo = steps.find((s) => s.id === currentStep);
    setIsStepValid(stepInfo?.isOptional ?? false);
  }, [currentStep, steps]);

  const totalVisibleSteps = visibleSteps.length;
  const currentVisibleIndex = useMemo(() => {
    const idx = visibleSteps.findIndex((s) => s.id === currentStep);
    return idx >= 0 ? idx + 1 : 1;
  }, [visibleSteps, currentStep]);
  const progressPercent =
    totalVisibleSteps > 1
      ? ((currentVisibleIndex - 1) / (totalVisibleSteps - 1)) * 100
      : 0;

  return {
    state: { currentStep, data, isStepValid },
    steps,
    visibleSteps,
    progress: { currentVisibleIndex, totalVisibleSteps, progressPercent },
    actions: {
      setCurrentStep,
      updateData,
      handleContinue,
      handleBack,
      onStepValidation,
    },
  } as const;
}
