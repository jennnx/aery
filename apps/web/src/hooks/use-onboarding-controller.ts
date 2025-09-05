import { useCallback, useEffect, useMemo, useState } from 'react';
import type { StepData, StepMeta } from '../types/onboarding.types';

/**
 * All steps in the onboarding flow. Defined outside the hook to avoid
 * re-creation on each render.
 */
const STEP_ID = {
  BUSINESS: 1,
  QUIZ_IDEA: 2,
  PRIMARY_GOAL: 3,
  EXTRA_DETAILS: 4,
  LEAD_COLLECTION: 5,
  ADDITIONAL_REQUESTS: 6,
} as const;

const ALL_STEPS: ReadonlyArray<StepMeta> = [
  { id: STEP_ID.BUSINESS, name: 'Business', isOptional: false },
  { id: STEP_ID.QUIZ_IDEA, name: 'Quiz Idea', isOptional: false },
  { id: STEP_ID.PRIMARY_GOAL, name: 'Primary Goal', isOptional: false },
  { id: STEP_ID.EXTRA_DETAILS, name: 'Extra Details', isOptional: false },
  { id: STEP_ID.LEAD_COLLECTION, name: 'Lead Collection', isOptional: false },
  {
    id: STEP_ID.ADDITIONAL_REQUESTS,
    name: 'Additional Requests',
    isOptional: true,
  },
];

/** Determine if step 4 (Extra Details) should be skipped for a goal. */
const SKIP_EXTRA_DETAILS_GOALS = new Set<NonNullable<StepData['primaryGoal']>>([
  'generate-leads',
  'generate-buzz',
] as const);
function shouldSkipExtraDetails(goal: StepData['primaryGoal'] | undefined) {
  return (
    !!goal && SKIP_EXTRA_DETAILS_GOALS.has(goal as NonNullable<typeof goal>)
  );
}

/**
 * Compute sensible defaults for lead collection settings based on the
 * selected goal. These values populate step 5 (Lead Collection) when the goal changes.
 */
function deriveLeadDefaults(
  goal: StepData['primaryGoal'] | undefined
): Partial<
  Pick<
    StepData,
    'leadCollectionEnabled' | 'leadCollectionOptional' | 'leadFields'
  >
> {
  switch (goal) {
    case 'generate-leads':
      return {
        leadCollectionEnabled: true,
        leadCollectionOptional: false,
        leadFields: ['email'],
      };
    case 'match-product':
      return {
        leadCollectionEnabled: true,
        leadCollectionOptional: true,
        leadFields: ['email'],
      };
    case 'generate-buzz':
      return {
        leadCollectionEnabled: false,
        leadCollectionOptional: true,
        leadFields: [],
      };
    case 'determine-eligibility':
      return {
        leadCollectionEnabled: true,
        leadCollectionOptional: false,
        leadFields: ['email', 'firstName', 'lastName'],
      };
    default:
      return {};
  }
}

/** Get the next step number, accounting for skipped steps. */
function nextStep(current: number, goal: StepData['primaryGoal'] | undefined) {
  if (current === STEP_ID.PRIMARY_GOAL && shouldSkipExtraDetails(goal))
    return STEP_ID.LEAD_COLLECTION;
  return Math.min(current + 1, ALL_STEPS.length);
}

/** Get the previous step number, accounting for skipped steps. */
function prevStep(current: number, goal: StepData['primaryGoal'] | undefined) {
  if (current === STEP_ID.LEAD_COLLECTION && shouldSkipExtraDetails(goal))
    return STEP_ID.PRIMARY_GOAL;
  return Math.max(current - 1, STEP_ID.BUSINESS);
}

export function useOnboardingController(initial?: Partial<StepData>) {
  const [currentStep, setCurrentStep] = useState<number>(1);
  // Initialise with sensible defaults and merge any provided initial data.
  const [data, setData] = useState<StepData>(() => {
    const base: StepData = {
      leadCollectionEnabled: true,
      leadCollectionOptional: false,
      leadFields: ['email'],
      customFields: [],
      ...(initial ?? {}),
    };
    return { ...deriveLeadDefaults(base.primaryGoal), ...base };
  });
  const [isStepValid, setIsStepValid] = useState<boolean>(false);

  const steps = ALL_STEPS;

  const visibleSteps = useMemo(
    () =>
      shouldSkipExtraDetails(data.primaryGoal)
        ? steps.filter(s => s.id !== STEP_ID.EXTRA_DETAILS)
        : steps,
    [data.primaryGoal, steps]
  );

  /**
   * Merge new data into the state. When the primary goal changes we also
   * apply the derived lead collection defaults.
   */
  const updateData = useCallback((newData: Partial<StepData>) => {
    setData(prev => {
      if (Object.prototype.hasOwnProperty.call(newData, 'primaryGoal')) {
        const derived = deriveLeadDefaults(newData.primaryGoal);
        return { ...prev, ...derived, ...newData };
      }
      return { ...prev, ...newData };
    });
  }, []);

  // Advance to the next step
  const handleContinue = useCallback(() => {
    setCurrentStep(s => nextStep(s, data.primaryGoal));
  }, [data.primaryGoal]);

  // Go back to the previous step
  const handleBack = useCallback(() => {
    setCurrentStep(s => prevStep(s, data.primaryGoal));
  }, [data.primaryGoal]);

  // Validation required to set continue button enabled
  const onStepValidation = useCallback((isValid: boolean) => {
    setIsStepValid(isValid);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        if (isStepValid && currentStep < steps.length) {
          handleContinue();
        }
      } else if (e.key === 'ArrowLeft') {
        if (currentStep > 1) {
          handleBack();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isStepValid, currentStep, steps.length, handleContinue, handleBack]);

  // If the user navigates to step 4 but it should be skipped, jump to step 5.
  useEffect(() => {
    if (
      currentStep === STEP_ID.EXTRA_DETAILS &&
      shouldSkipExtraDetails(data.primaryGoal)
    ) {
      setCurrentStep(STEP_ID.LEAD_COLLECTION);
    }
  }, [currentStep, data.primaryGoal]);

  useEffect(() => {
    const stepInfo = steps.find(s => s.id === currentStep);
    setIsStepValid(stepInfo?.isOptional ?? false);
  }, [currentStep, steps]);

  const totalVisibleSteps = visibleSteps.length;
  const currentVisibleIndex = useMemo(() => {
    const idx = visibleSteps.findIndex(s => s.id === currentStep);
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
