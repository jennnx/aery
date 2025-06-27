import type { PrismaClient } from '$/generated/prisma/client';
import type { User } from '$/generated/prisma/client';
import type { PerplexityService } from '$/services/perplexity.service';
import type { Redis } from 'ioredis';
import type { Logger } from 'pino';
import type { loadEnv } from '../infrastructure/env';
import type { WorkerService } from '../jobs/worker';
import type { CronManager } from '../scheduling/cron';
import type { LLMs } from '../services/llms';

export type AppBindings = {
  prisma: PrismaClient;
  redis: Redis;
  logger: Logger;
  env: ReturnType<typeof loadEnv>;
  cron: CronManager;
  worker: WorkerService;
  llms: LLMs;
  perplexity: PerplexityService;
};

export type AppVariables = {
  user: User;
  activeBusinessProfileId: string;
  requestId: string;
  sessionId: string;
};

export type AppContext = {
  Bindings: AppBindings;
  Variables: AppVariables & AppBindings;
};

export type { User };
