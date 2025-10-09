import { z } from 'zod';

/**
 * Environment variable schema for marketing app.
 *
 * All environment variables used in the marketing app should be defined here
 * to ensure type safety and proper validation.
 */
const envSchema = z.object({
  // PostHog configuration
  NEXT_PUBLIC_POSTHOG_KEY: z.string().min(1, 'NEXT_PUBLIC_POSTHOG_KEY is required'),
  NEXT_PUBLIC_POSTHOG_HOST: z.string().optional(),

  // Application URLs
  NEXT_PUBLIC_APP_URL: z.string().default('http://localhost:3000'),
  VITE_AERYS_CREATE_ACCOUNT_URL: z.string().optional(),

  // Node environment
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
});

/**
 * Validated and typed environment variables.
 *
 * Use this instead of accessing process.env directly.
 * This ensures all required variables are present and properly typed.
 */
export const env = envSchema.parse({
  NEXT_PUBLIC_POSTHOG_KEY: process.env.NEXT_PUBLIC_POSTHOG_KEY,
  NEXT_PUBLIC_POSTHOG_HOST: process.env.NEXT_PUBLIC_POSTHOG_HOST,
  NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
  VITE_AERYS_CREATE_ACCOUNT_URL: process.env.VITE_AERYS_CREATE_ACCOUNT_URL,
  NODE_ENV: process.env.NODE_ENV,
});

export type Env = z.infer<typeof envSchema>;
