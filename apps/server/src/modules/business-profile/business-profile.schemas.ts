import { BusinessProfileSchema } from '$/generated/prisma/zod';
import { z } from 'zod';
import { businessCategories } from './business-profile.constants';

export { BusinessProfileSchema };
export const CreateBusinessProfileRequestSchema = BusinessProfileSchema.omit({
  id: true,
  userId: true,
  createdAt: true,
  updatedAt: true,
})
  .partial()
  .required({
    name: true, // Only name is required for creation
  });

export const UpdateBusinessProfileRequestSchema =
  BusinessProfileSchema.partial().omit({
    id: true,
    userId: true,
    createdAt: true,
    updatedAt: true,
  });
export const ValidateUrlRequestSchema = z.object({
  url: z.string().url('Must be a valid URL'),
});

export const ValidateUrlResponseSchema = z.object({
  valid: z.boolean(),
  error: z.string().optional(),
});

export const AISanityCheckResponseSchema = z.object({
  isLegitimateEntity: z.boolean(),
  isWellKnown: z.boolean(),
  reasoningText: z.string(),
});

// Business profiling strategy types
export type BusinessProfilingStrategy =
  | 'ABORT' // Not a legitimate business entity
  | 'RESEARCH' // Unknown entity - needs web research
  | 'ANALYZE_WITHOUT_RESEARCH'; // Well-known entity - can analyze directly

// Schema for AI-generated business profile data
export const BusinessProfileDataSchema = z.object({
  businessOverview: z
    .string()
    .describe('A one-paragraph summary of the business'),
  category: z
    .enum(businessCategories.map(c => c.slug) as [string, ...string[]])
    .describe('Business category classification'),
  idealCustomerProfile: z
    .array(z.string())
    .describe('Array of detailed customer persona descriptions'),
  productAndPricingSummary: z
    .string()
    .describe('Comprehensive summary of offerings and pricing strategy'),
  brandVoiceTone: z
    .string()
    .describe('Description of the brand voice, tone, and personality'),
});

export type BusinessProfileData = z.infer<typeof BusinessProfileDataSchema>;

// Schema for the AI-generated business profile summary
export const BusinessProfileSummarySchema = z.object({
  elevatorPitch: z
    .string()
    .describe(
      'One-liner that captures what they do, without using any dramatic jargon.'
    ),
  coreValueProps: z
    .array(z.string())
    .max(3)
    .describe('2-3 core value propositions'),
  keyOfferings: z
    .array(
      z.object({
        name: z.string(),
        description: z.string().describe('One-line description'),
      })
    )
    .max(5)
    .describe('Their main products/services'),
  targetSegments: z
    .array(
      z.object({
        title: z.string(),
        description: z.string(),
      })
    )
    .max(4)
    .describe('Who they sell to'),
  differentiators: z.array(z.string()).describe('What makes them special'),
  brandPersonality: z
    .object({
      tone: z.string().describe('e.g., Professional yet approachable'),
      attributes: z
        .array(z.string())
        .describe('e.g., innovative, customer-focused'),
    })
    .describe('Their vibe'),
});

export type BusinessProfileSummary = z.infer<
  typeof BusinessProfileSummarySchema
>;

export const BusinessProfileResponseSchema = BusinessProfileSchema.extend({
  categoryName: z.string().optional(),
  summary: BusinessProfileSummarySchema.optional(),
});

// Type exports - re-export generated types
export type BusinessProfile = z.infer<typeof BusinessProfileSchema>;
export type BusinessProfileResponse = z.infer<
  typeof BusinessProfileResponseSchema
>;
export type CreateBusinessProfileRequest = z.infer<
  typeof CreateBusinessProfileRequestSchema
>;
export type UpdateBusinessProfileRequest = z.infer<
  typeof UpdateBusinessProfileRequestSchema
>;
export type ValidateUrlRequest = z.infer<typeof ValidateUrlRequestSchema>;
export type ValidateUrlResponse = z.infer<typeof ValidateUrlResponseSchema>;
export type AISanityCheckResponse = z.infer<typeof AISanityCheckResponseSchema>;
