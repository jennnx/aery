import { z } from 'zod';

// Shared, reusable field schema used across modules
export const CustomFieldSchema = z.object({
  id: z.string().min(1, 'id is required'),
  name: z.string().trim().min(1, 'name is required').max(64),
  type: z.enum(['text', 'email', 'tel', 'number']),
});
export type CustomField = z.infer<typeof CustomFieldSchema>;
