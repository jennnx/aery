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
            'Component identifier in kebab-case only, e.g., "bullet-summary", "score-group", "cta"'
          ),
        // Props are free-form; component-level adapters interpret keys like children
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
      z.string().describe('Placeholder id referenced in md via [[BLOCK:id]]'),
      BlockSpecSchema
    )
    .describe('Mapping from placeholder id to block specification'),
});
