// Import generated Zod schemas for Prisma models
import { HealthSchema } from '$/generated/prisma/zod';
import type { z } from 'zod';

export { HealthSchema };
export const CreateHealthRequestSchema = HealthSchema.omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const UpdateHealthRequestSchema = HealthSchema.partial().omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// Response schema - use the generated schema directly
export const HealthResponseSchema = HealthSchema;

// Type exports - re-export generated types
export type Health = z.infer<typeof HealthSchema>;
export type CreateHealthRequest = z.infer<typeof CreateHealthRequestSchema>;
export type UpdateHealthRequest = z.infer<typeof UpdateHealthRequestSchema>;
export type HealthResponse = z.infer<typeof HealthResponseSchema>;
