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
