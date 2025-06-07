import type { z } from 'zod';
// Import generated Zod schemas for Prisma models
import {
  HealthSchema,
  HealthCreateInputSchema,
  HealthUpdateInputSchema,
} from '$/generated/prisma/zod';

export { HealthSchema };
export const CreateHealthRequestSchema = HealthCreateInputSchema;
export const UpdateHealthRequestSchema = HealthUpdateInputSchema;

// Response schema - use the generated schema directly
export const HealthResponseSchema = HealthSchema;

// Type exports - re-export generated types
export type Health = z.infer<typeof HealthSchema>;
export type CreateHealthRequest = z.infer<typeof CreateHealthRequestSchema>;
export type UpdateHealthRequest = z.infer<typeof UpdateHealthRequestSchema>;
export type HealthResponse = z.infer<typeof HealthResponseSchema>;
