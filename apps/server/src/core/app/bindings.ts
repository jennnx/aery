import { createPerplexityService } from '$/services/perplexity.service';
import { loadEnv } from '../infrastructure/env';
import { createLogger } from '../infrastructure/logger';
import { WorkerService } from '../jobs/worker';
import { createCronManager } from '../scheduling/cron';
import { createLLMs } from '../services/llms';
import { prisma } from '../services/prisma';
import { createRedisClient } from '../services/redis';
import type { AppBindings } from './types';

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
