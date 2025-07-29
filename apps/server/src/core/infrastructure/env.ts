import { z } from 'zod';

const EnvSchema = z.object({
  // Database
  DATABASE_URL: z.url(),

  // Redis
  REDIS_HOST: z.string().default('127.0.0.1'),
  REDIS_PASSWORD: z.string().optional(),
  // Note -- we use prefault here since zod 4 updates have diff. default behavior
  REDIS_PORT: z.string().transform(Number).prefault('6379'),

  // Mail
  MAIL_MAILER: z.string().default('resend'),
  MAIL_FROM_ADDRESS: z.email(),
  MAIL_FROM_NAME: z.string().optional(),
  RESEND_API_KEY: z.string(),

  GOOGLE_CLIENT_ID: z.string(),
  GOOGLE_CLIENT_SECRET: z.string(),

  OPENAI_API_KEY: z.string(),
  ANTHROPIC_API_KEY: z.string(),
  GEMINI_API_KEY: z.string(),
  PERPLEXITY_API_KEY: z.string(),

  // WorkOS
  WORKOS_CLIENT_ID: z.string(),
  WORKOS_API_KEY: z.string(),
  WORKOS_COOKIE_PASSWORD: z.string(),

  // App
  NODE_ENV: z.enum(['development', 'production', 'test']),
  PORT: z.string().transform(Number).prefault('8282'),
  LOG_LEVEL: z.enum(['trace', 'debug', 'info', 'warn', 'error', 'fatal']),
  E2E_TEST_MODE: z.string().optional().default('false'),

  AERY_CLIENT_URL: z.url(),
});

export type Env = z.infer<typeof EnvSchema>;

let cachedEnv: Env | undefined;

export function loadEnv(): Env {
  if (cachedEnv) return cachedEnv;

  cachedEnv = EnvSchema.parse(process.env);
  return cachedEnv;
}

export function getRedisUrl(env: Env): string {
  if (env.REDIS_PASSWORD) {
    return `redis://:${env.REDIS_PASSWORD}@${env.REDIS_HOST}:${env.REDIS_PORT}`;
  }
  return `redis://${env.REDIS_HOST}:${env.REDIS_PORT}`;
}
