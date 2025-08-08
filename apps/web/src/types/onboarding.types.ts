export type QuizGoal =
  | "generate-leads"
  | "match-product"
  | "generate-buzz"
  | "determine-eligibility";

export type StepData = {
  businessName?: string;
  websiteUrl?: string;
  businessProfileId?: string;
  quizIdea?: string;
  primaryGoal?: QuizGoal;
  extraDetails?: string[];
  // Match (Recommendation)
  matchMode?: "auto" | "custom";
  matchItems?: Array<{ name: string; url?: string }>;
  // Eligibility (Qualification)
  eligibilityTarget?: string;
  eligibilityRules?: string;
  leadCollectionEnabled?: boolean;
  leadCollectionOptional?: boolean;
  leadFields?: string[];
  customFields?: Array<{ id: string; name: string; type: string }>;
  additionalRequests?: string;
};

export type StepMeta = {
  id: number;
  name: string;
  isOptional: boolean;
};
