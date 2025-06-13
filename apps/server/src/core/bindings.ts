import { createPerplexityService } from '$/services/perplexity.service';
import { createCronManager } from './cron';
import { loadEnv } from './env';
import { createLLMs } from './llms';
import { createLogger } from './logger';
import { prisma } from './prisma';
import { createRedisClient } from './redis';
import type { AppBindings } from './types';
import { WorkerService } from './worker';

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
    worker: new WorkerService(logger, env),
    llms: createLLMs(env),
    perplexity: createPerplexityService(env, logger),
    ...overrides,
  };
}
