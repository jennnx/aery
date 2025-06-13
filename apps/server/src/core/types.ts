import type { PrismaClient } from '$/generated/prisma/client';
import type { User } from '$/generated/prisma/client';
import type { Redis } from 'ioredis';
import type { Logger } from 'pino';
import type { CronManager } from './cron';
import type { loadEnv } from './env';
import type { WorkerService } from './worker';
import type { LLMs } from './llms';

export type AppBindings = {
  prisma: PrismaClient;
  redis: Redis;
  logger: Logger;
  env: ReturnType<typeof loadEnv>;
  cron: CronManager;
  worker: WorkerService;
  llms: LLMs;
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
