import { prisma } from './prisma';
import { createRedisClient } from './redis';
import { createLogger } from './logger';
import { loadEnv } from './env';
import { createCronManager } from './cron';
import type { AppBindings, LLMs } from './types';
import { WorkerService } from './worker';
import { createOpenAI } from '@ai-sdk/openai';
import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { createAnthropic } from '@ai-sdk/anthropic';

function createLLMs(env: ReturnType<typeof loadEnv>): LLMs {
  // Create provider instances with API keys
  const openaiProvider = createOpenAI({
    apiKey: env.OPENAI_API_KEY,
  });

  const googleProvider = createGoogleGenerativeAI({
    apiKey: env.GEMINI_API_KEY,
  });

  const anthropicProvider = createAnthropic({
    apiKey: env.ANTHROPIC_API_KEY,
  });

  return {
    openai: {
      'gpt-4o-mini': openaiProvider('gpt-4o-mini'),
    },
    google: {
      'gemini-2.0-flash-exp': googleProvider('gemini-2.0-flash-exp'),
      'gemini-2.5-flash': googleProvider('gemini-2.5-flash'),
      'gemini-2.5-pro': googleProvider('gemini-2.5-pro'),
    },
    claude: {
      'claude-3-5-sonnet-20241022': anthropicProvider(
        'claude-3-5-sonnet-20241022'
      ),
      'claude-3-opus-20240229': anthropicProvider('claude-3-opus-20240229'),
    },
  };
}

export function createBindings(overrides?: Partial<AppBindings>): AppBindings {
  const env = loadEnv();
  const redis = createRedisClient(env);
  const logger = createLogger({ level: env.LOG_LEVEL });

  return {
    prisma,
    redis,
    logger,
    env,
    cron: createCronManager(logger),
    worker: new WorkerService(redis, logger),
    llms: createLLMs(env),
    ...overrides,
  };
}
