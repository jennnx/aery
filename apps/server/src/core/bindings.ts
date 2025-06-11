import { prisma } from './prisma';
import { createRedisClient } from './redis';
import { createQueue } from './queue';
import { createLogger } from './logger';
import { loadEnv } from './env';
import { createCronManager } from './cron';
import type { AppBindings } from './types';

export function createBindings(overrides?: Partial<AppBindings>): AppBindings {
  const env = loadEnv();
  const redis = createRedisClient(env);
  const logger = createLogger({ level: env.LOG_LEVEL });

  return {
    prisma,
    redis,
    queue: createQueue('main', redis),
    logger,
    env,
    cron: createCronManager(logger),
    ...overrides,
  };
}
