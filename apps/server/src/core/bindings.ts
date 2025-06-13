import { prisma } from './prisma';
import { createRedisClient } from './redis';
import { createLogger } from './logger';
import { loadEnv } from './env';
import { createCronManager } from './cron';
import type { AppBindings } from './types';
import { WorkerService } from './worker';
import { createLLMs } from './llms';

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
