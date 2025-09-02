import { z } from 'zod';

// Quiz goal
export const OnboardingGoalSchema = z.enum([
  'generate-leads',
  'match-product',
  'generate-buzz',
  'determine-eligibility',
]);
export type OnboardingGoal = z.infer<typeof OnboardingGoalSchema>;

// Lead field ids supported by the UI
export const LeadFieldIdSchema = z.enum([
  'email',
  'firstName',
  'lastName',
  'phone',
  'address',
]);
export type LeadFieldId = z.infer<typeof LeadFieldIdSchema>;

// Custom field
export const CustomFieldSchema = z.object({
  id: z.string(),
  name: z.string(),
  type: z.enum(['text', 'email', 'tel', 'number']),
});
export type CustomField = z.infer<typeof CustomFieldSchema>;

// Match item: at least one of name or url must be present with length >= 2
export const MatchItemSchema = z
  .object({ name: z.string().optional(), url: z.string().optional() })
  .superRefine((val, ctx) => {
    const nameOk = typeof val.name === 'string' && val.name.trim().length >= 2;
    const urlOk = typeof val.url === 'string' && val.url.trim().length >= 2;
    if (!nameOk && !urlOk) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Each match item must include a name or url',
      });
    }
  });
export type MatchItem = z.infer<typeof MatchItemSchema>;

// Base shape used by both in-progress and complete variants
const OnboardingBase = {
  quizIdea: z.string().optional(),
  primaryGoal: OnboardingGoalSchema.optional(),
  matchMode: z.enum(['auto', 'custom']).optional(),
  matchItems: z.array(MatchItemSchema).optional(),
  eligibilityTarget: z.string().optional(),
  eligibilityRules: z.string().optional(),
  leadCollectionEnabled: z.boolean().optional(),
  leadCollectionOptional: z.boolean().optional(),
  // Allow both the constrained list and forward-compatible string values
  leadFields: z.array(z.union([LeadFieldIdSchema, z.string()])).optional(),
  customFields: z.array(CustomFieldSchema).optional(),
  additionalRequests: z.string().optional(),
} as const;

// In-Progress Schema for client-side validation
export const OnboardingStepDataInProgressSchema = z.object({
  businessName: z.string().optional(),
  websiteUrl: z.string().optional(),
  businessProfileId: z.string().optional(),
  ...OnboardingBase,
});

export type OnboardingStepDataInProgress = z.infer<
  typeof OnboardingStepDataInProgressSchema
>;

// Server-side schema for backend workflows/actions — strict validation
function onboardingFinalRefine(val: unknown, ctx: z.RefinementCtx) {
  const v = val as {
    primaryGoal?: string;
    matchMode?: string;
    matchItems?: unknown[];
    eligibilityTarget?: string | null;
    leadCollectionEnabled?: boolean | null;
    leadFields?: unknown[];
    customFields?: unknown[];
  };

  if (v.primaryGoal === 'match-product') {
    if (!v.matchMode) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['matchMode'],
        message: 'matchMode is required for match-product',
      });
    }
    if (v.matchMode === 'custom') {
      const count = (v.matchItems ?? []).length;
      if (count < 2) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['matchItems'],
          message: 'Provide at least 2 items when matchMode is custom',
        });
      }
    }
  }
  if (v.primaryGoal === 'determine-eligibility') {
    if (!v.eligibilityTarget || v.eligibilityTarget.trim().length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['eligibilityTarget'],
        message: 'eligibilityTarget is required for determine-eligibility',
      });
    }
  }
  // If goal is generate-leads, lead collection must be enabled
  if (v.primaryGoal === 'generate-leads') {
    if (!v.leadCollectionEnabled) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['leadCollectionEnabled'],
        message: 'leadCollection must be enabled for generate-leads goal',
      });
    }
  }
  // If lead collection is enabled, require at least one lead field or custom field
  if (v.leadCollectionEnabled) {
    const numLeadFields = (v.leadFields ?? []).length;
    const numCustom = (v.customFields ?? []).length;
    if (numLeadFields + numCustom < 1) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['leadFields'],
        message:
          'At least one lead field or custom field is required when lead collection is enabled',
      });
    }
  }
}

export const OnboardingStepDataSchema = z
  .object({
    ...OnboardingBase,
    businessProfileId: z.string(),
    primaryGoal: OnboardingGoalSchema, // required here
  })
  .superRefine(onboardingFinalRefine);

export type OnboardingStepData = z.infer<typeof OnboardingStepDataSchema>;
