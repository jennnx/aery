/**
 * Configuration for mock data seeding
 */

import { z } from 'zod';
export const SeedConfigSchema = z.object({
  numProfiles: z.number().min(1).max(10).optional().default(3),
  minQuizzesPerProfile: z.number().min(1).max(20).optional().default(1),
  maxQuizzesPerProfile: z.number().min(1).max(20).optional().default(5),
  minSubmissionsPerQuiz: z.number().min(1).max(200).optional().default(20),
  maxSubmissionsPerQuiz: z.number().min(1).max(500).optional().default(35),
  questionsPerQuiz: z.number().min(1).max(20).optional().default(5),
  // Sessions (impressions/start/complete) generation knobs
  minSessionsPerQuiz: z.number().min(1).max(2000).optional().default(50),
  maxSessionsPerQuiz: z.number().min(1).max(5000).optional().default(120),
  startRate: z.number().min(0).max(1).optional().default(0.85),
  completionRate: z.number().min(0).max(1).optional().default(0.7),
  embedShare: z.number().min(0).max(1).optional().default(0.4),
});

export type SeedConfig = z.infer<typeof SeedConfigSchema>;
