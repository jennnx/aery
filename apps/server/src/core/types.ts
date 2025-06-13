import type { PrismaClient } from '$/generated/prisma/client';
import type { User } from '$/generated/prisma/client';
import type { PerplexityService } from '$/services/perplexity.service';
import type { Redis } from 'ioredis';
import type { Logger } from 'pino';
import type { CronManager } from './cron';
import type { loadEnv } from './env';
import type { LLMs } from './llms';
import type { WorkerService } from './worker';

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
