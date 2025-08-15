import type {
  OnboardingStepDataInProgress as StepData,
  OnboardingGoal as QuizGoal,
} from "@aery/types";

export type { StepData, QuizGoal };

export type StepMeta = {
  id: number;
  name: string;
  isOptional: boolean;
};
