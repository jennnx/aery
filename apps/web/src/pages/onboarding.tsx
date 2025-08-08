import { useCallback } from "react";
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

  const handleSubmit = useCallback(() => {
    alert("Creating quiz… (stub)\n\nWe will wire this to Convex next.");
    console.log("Submitting onboarding data:", data);
  }, [data]);

  const renderStep = () => {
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

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <TopBar />
      <div className="flex-1 flex items-center justify-center px-6">
        <div className="w-full max-w-md text-center">{renderStep()}</div>
      </div>
      <BottomNav
        canGoBack={currentStep !== 1}
        canContinue={isStepValid}
        onBack={handleBack}
        onContinue={handleContinue}
        onSubmit={handleSubmit}
        isFinalStep={currentVisibleIndex >= totalVisibleSteps}
        progressPercent={progressPercent}
        stepLabel={`Step ${currentVisibleIndex} of ${totalVisibleSteps}`}
      />
    </div>
  );
}
