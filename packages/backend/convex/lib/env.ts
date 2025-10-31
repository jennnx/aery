import { z } from 'zod';

/**
 * Environment variable schema for Convex backend.
 *
 * All environment variables used in the backend should be defined here
 * to ensure type safety and proper validation.
 */
const envSchema = z.object({
  // Stripe configuration
  STRIPE_SECRET_KEY: z.string().min(1, 'STRIPE_SECRET_KEY is required'),
  STRIPE_WEBHOOK_SECRET: z.string().min(1, 'STRIPE_WEBHOOK_SECRET is required'),

  // Stripe pricing IDs
  STRIPE_PRICE_LAUNCH_MONTH: z.string().min(1, 'STRIPE_PRICE_LAUNCH_MONTH is required'),
  STRIPE_PRICE_LAUNCH_YEAR: z.string().min(1, 'STRIPE_PRICE_LAUNCH_YEAR is required'),
  STRIPE_PRICE_PRO_MONTH: z.string().min(1, 'STRIPE_PRICE_PRO_MONTH is required'),
  STRIPE_PRICE_PRO_YEAR: z.string().min(1, 'STRIPE_PRICE_PRO_YEAR is required'),
  STRIPE_PRICE_SCALE_MONTH: z.string().min(1, 'STRIPE_PRICE_SCALE_MONTH is required'),
  STRIPE_PRICE_SCALE_YEAR: z.string().min(1, 'STRIPE_PRICE_SCALE_YEAR is required'),

  // Stripe coupons
  PRO_FIFTY_OFF_COUPON: z.string().min(1, 'PRO_FIFTY_OFF_COUPON is required'),

  // AI API keys
  OPENROUTER_API_KEY: z.string().min(1, 'OPENROUTER_API_KEY is required'),
  EXA_API_KEY: z.string().min(1, 'EXA_API_KEY is required'),
  OPENAI_API_KEY: z.string().min(1, 'OPENAI_API_KEY is required'),
  PEXELS_API_KEY: z.string().min(1, 'PEXELS_API_KEY is required'),

  // HubSpot integration
  HUBSPOT_CLIENT_ID: z.string().min(1, 'HUBSPOT_CLIENT_ID is required'),
  HUBSPOT_CLIENT_SECRET: z.string().min(1, 'HUBSPOT_CLIENT_SECRET is required'),
  HUBSPOT_REDIRECT_URI: z.string().min(1, 'HUBSPOT_REDIRECT_URI is required'),

  // Pipedrive integration
  PIPEDRIVE_CLIENT_ID: z.string().min(1, 'PIPEDRIVE_CLIENT_ID is required'),
  PIPEDRIVE_CLIENT_SECRET: z.string().min(1, 'PIPEDRIVE_CLIENT_SECRET is required'),
  PIPEDRIVE_REDIRECT_URI: z.string().min(1, 'PIPEDRIVE_REDIRECT_URI is required'),

  // Application configuration
  CLIENT_ORIGIN: z.string().default('http://localhost:5173'),
  QUIZ_RUNTIME_ORIGIN: z.string(),

  // Admin configuration
  ADMIN_EMAILS: z.string().default(''),

  AUTH_SECRET: z.string().min(1, 'AUTH_SECRET is required'),

  // Environment detection
  DEV: z
    .string()
    .optional()
    .transform(val => val === 'development')
    .default('production'),
});

/**
 * Validated and typed environment variables.
 *
 * Use this instead of accessing process.env directly.
 * This ensures all required variables are present and properly typed.
 */
export const env = envSchema.parse(process.env);

export type Env = z.infer<typeof envSchema>;
