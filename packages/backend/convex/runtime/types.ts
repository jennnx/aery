import z from 'zod';

/**
 * Single source of truth for lead score validation.
 * Intentionally using z.union: User may ask AI to record a letter grade instead of a number.
 */
const LeadScoreSchema = z
  .union([z.number(), z.string()])
  .describe(
    'A number between 1 and 10, or a letter grade. Default to Number unless user asks otherwise.'
  );

export const LeadProcessingOutputSchema = z.object({
  leadScore: LeadScoreSchema,
  notes: z.optional(z.string()),
  pii: z.object({
    email: z.optional(z.string()),
    name: z.optional(z.string()),
    companyName: z.optional(z.string()),
    firstName: z.optional(z.string()),
    lastName: z.optional(z.string()),
    fullName: z.optional(z.string()),
    phone: z.optional(z.string()),
    address: z.optional(z.string()),
    other: z.optional(z.string()),
  }),
});

/**
 * Exported type for Lead PII data.
 * Single source of truth - DO NOT manually redefine.
 */
export type LeadPii = z.infer<typeof LeadProcessingOutputSchema>['pii'];

/**
 * Schema for preview results that combines personalized result content with lead scoring.
 * Used in preview flow to return both result markdown and lead data in a single AI call.
 */
export const PreviewResultWithLeadSchema = z.object({
  result: z.string().describe('Personalized quiz result in markdown format'),
  leadScore: LeadScoreSchema,
  notes: z.optional(z.string()).describe('Optional notes about the lead'),
});

// ----------------------------------------------------------------------------
// Single-agent JSON plan for results generation (Markdown + component blocks)
// ----------------------------------------------------------------------------

export type BlockSpec = {
  component: string;
  props: Record<string, unknown>;
};

export const BlockSpecSchema: z.ZodType<BlockSpec> = z.lazy(
  (): z.ZodType<BlockSpec> =>
    z
      .object({
        component: z
          .string()
          .regex(/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/)
          .describe(
            'Component identifier in kebab-case only, e.g., "snapshot", "score-group", "cta"'
          ),
        // Props are free-form; component-level adapters interpret keys like richText/children
        props: z.record(z.unknown()),
      })
      .strict()
);

export type ResultPlan = {
  md: string;
  blocks: Record<string, BlockSpec>;
};

export const ResultPlanSchema = z.object({
  md: z
    .string()
    .describe('Primary Markdown content with [[BLOCK:id]] placeholders on their own lines'),
  blocks: z
    .record(
      z
        .string()
        .regex(/^[A-Za-z0-9_-]{1,40}$/)
        .describe('Placeholder id referenced in md via [[BLOCK:id]]'),
      BlockSpecSchema
    )
    .describe('Mapping from placeholder id to block specification'),
});

export const ResultPlanWithLeadSchema = ResultPlanSchema.extend({
  leadScore: LeadScoreSchema,
  notes: z.optional(z.string()),
});
