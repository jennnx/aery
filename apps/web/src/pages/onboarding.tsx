import Step0BusinessInfo from "@/components/onboarding/step0-business-info";
import Step1QuizIdea from "@/components/onboarding/step1-quiz-idea";
import Step2PrimaryGoal from "@/components/onboarding/step2-primary-goal";
import Step3MatchProduct from "@/components/onboarding/step3-match-product";
import Step3Eligibility from "@/components/onboarding/step3-eligibility";
import Step4LeadCollection from "@/components/onboarding/step4-lead-collection";
import Step5AdditionalRequests from "@/components/onboarding/step5-additional-requests";
import { BottomNav } from "../components/onboarding/common/bottom-nav";
import { TopBar } from "../components/onboarding/common/top-bar";
import { useOnboardingController } from "../hooks/use-onboarding-controller";
import { OnboardingStepDataSchema } from "@aery/types";
import { useEffect, useMemo, useState } from "react";
import { useMutation } from "convex/react";
import { api } from "@aery/backend/_generated/api";
import type { Id } from "@aery/backend/_generated/dataModel";
import { IdeationPolling } from "@/components/onboarding/ideation-polling";
import { IdeationResults } from "@/components/onboarding/ideation-results";
import { useIdeation } from "@/hooks/use-ideation";
import { useLocation } from "react-router";
import { toast } from "@aery/ui/components/sonner";

export default function Onboarding() {
  const { state, progress, actions } = useOnboardingController();
  const { currentStep, data, isStepValid } = state;
  const { currentVisibleIndex, totalVisibleSteps, progressPercent } = progress;
  const {
    setCurrentStep,
    updateData,
    handleContinue,
    handleBack,
    onStepValidation,
  } = actions;

  const startIdeation = useMutation(
    api.quizIdeas.workflows.startIdeateQuzWorkflow,
  );
  const restartIdeation = useMutation(api.quizIdeas.workflows.restartIdeation);

  // Safe Convex arg typing: pass undefined to skip calling the query
  const profileId: Id<"businessProfiles"> | undefined = useMemo(() => {
    const v = data.businessProfileId;
    return v ? (v as Id<"businessProfiles">) : undefined;
  }, [data.businessProfileId]);
  const location = useLocation();

  const {
    status,
    isPolling,
    isFinished,
    isError,
    progressPercent: ideationProgress,
  } = useIdeation(
    profileId,
    new URLSearchParams(location.search).get("ideationId") as
      | Id<"quizIdeations">
      | undefined,
  );

  const [suppressIdeation, setSuppressIdeation] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (isSubmitting) return;
    const validatedData = OnboardingStepDataSchema.safeParse(data);
    if (!validatedData.success) {
      toast.error("Some fields are invalid. Please review and try again.");
      return;
    }
    setSuppressIdeation(false);
    try {
      setIsSubmitting(true);
      await startIdeation({ preferences: validatedData.data });
    } catch {
      toast.error("Failed to start ideation. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  useEffect(() => {
    if (isError) setCurrentStep(6);
  }, [isError, setCurrentStep]);

  const handleStartOver = () => {
    // Keep businessProfileId; reset other fields and step
    updateData({
      quizIdea: undefined,
      primaryGoal: undefined,
      matchMode: undefined,
      matchItems: [],
      eligibilityTarget: undefined,
      eligibilityRules: undefined,
      leadCollectionEnabled: true,
      leadCollectionOptional: false,
      leadFields: ["email"],
      customFields: [],
      additionalRequests: "",
    });
    setSuppressIdeation(true);
    setCurrentStep(2);
  };

  const handleRegenerate = async (tweak?: string) => {
    if (!profileId) return;
    await restartIdeation({
      businessProfileId: profileId,
      mode: "regenerate",
      tweak: (tweak ?? "").trim() || undefined,
    });
    setSuppressIdeation(false);
  };

  const renderStep = () => {
    if (isPolling)
      return <IdeationPolling step={status.step} progress={ideationProgress} />;
    if (isFinished && !suppressIdeation)
      return (
        <IdeationResults
          concepts={status.concepts}
          businessProfileId={profileId}
          ideationId={status.ideationId}
          onStartOver={handleStartOver}
          onRegenerate={handleRegenerate}
        />
      );

    switch (currentStep) {
      case 1:
        return (
          <Step0BusinessInfo
            data={data}
            updateData={updateData}
            onValidation={onStepValidation}
            onStarted={() => setCurrentStep(2)}
          />
        );
      case 2:
        return (
          <Step1QuizIdea
            data={data}
            updateData={updateData}
            onValidation={onStepValidation}
          />
        );
      case 3:
        return (
          <Step2PrimaryGoal
            data={data}
            updateData={updateData}
            onValidation={onStepValidation}
          />
        );
      case 4:
        if (data.primaryGoal === "match-product") {
          return (
            <Step3MatchProduct
              data={data}
              updateData={updateData}
              onValidation={onStepValidation}
            />
          );
        }
        if (data.primaryGoal === "determine-eligibility") {
          return (
            <Step3Eligibility
              data={data}
              updateData={updateData}
              onValidation={onStepValidation}
            />
          );
        }
        return null;
      case 5:
        return (
          <Step4LeadCollection
            data={data}
            updateData={updateData}
            onValidation={onStepValidation}
          />
        );
      case 6:
        return (
          <Step5AdditionalRequests
            data={data}
            updateData={updateData}
            onValidation={onStepValidation}
          />
        );
      default:
        return null;
    }
  };

  const showNav = !isPolling && !(isFinished && !suppressIdeation);
  const showingIdeationResults = isFinished && !suppressIdeation;

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <TopBar />
      <div
        className={
          "flex-1 " +
          (showingIdeationResults
            ? "px-0"
            : "flex items-center justify-center px-6")
        }
      >
        {showingIdeationResults ? (
          <div className="w-full">{renderStep()}</div>
        ) : (
          <div className="w-full max-w-3xl text-center">{renderStep()}</div>
        )}
      </div>
      {showNav && (
        <BottomNav
          canGoBack={currentStep !== 1}
          canContinue={isStepValid}
          onBack={handleBack}
          onContinue={handleContinue}
          onSubmit={handleSubmit}
          isFinalStep={currentVisibleIndex >= totalVisibleSteps}
          isSubmitting={isSubmitting}
          progressPercent={progressPercent}
          stepLabel={`Step ${currentVisibleIndex} of ${totalVisibleSteps}`}
        />
      )}
    </div>
  );
}
