import z from 'zod';

export const LeadProcessingOutputSchema = z.object({
  // intentionally using z.union: User may ask AI to record a letter grade instead, for example.
  leadScore: z
    .union([z.number(), z.string()])
    .describe(
      'A number between 1 and 10, or a letter grade. Default to Number unless user asks otherwise.'
    ),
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
