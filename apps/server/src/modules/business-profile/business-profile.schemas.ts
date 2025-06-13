import { z } from 'zod';
import {
  BusinessProfileSchema,
  BusinessProfileUncheckedCreateWithoutUserInputSchema,
  BusinessProfileUncheckedUpdateWithoutUserInputSchema,
} from '$/generated/prisma/zod';

export { BusinessProfileSchema };
export const CreateBusinessProfileRequestSchema =
  BusinessProfileUncheckedCreateWithoutUserInputSchema;
export const UpdateBusinessProfileRequestSchema =
  BusinessProfileUncheckedUpdateWithoutUserInputSchema;
export const BusinessProfileResponseSchema = BusinessProfileSchema.extend({
  categoryName: z.string().optional(),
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
  reasoning: z.string(),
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

// Business profiling strategy types
export type BusinessProfilingStrategy = 
  | 'ABORT'                    // Not a legitimate business entity
  | 'RESEARCH'                 // Unknown entity - needs web research
  | 'ANALYZE_WITHOUT_RESEARCH'; // Well-known entity - can analyze directly
