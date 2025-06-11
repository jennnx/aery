import type { PrismaClient } from '$/generated/prisma/client';
import type { Redis } from 'ioredis';
import type { Queue } from 'bullmq';
import type { Logger } from 'pino';
import type { loadEnv } from './env';
import type { User } from '$/generated/prisma/zod';
import type { CronManager } from './cron';

export type AppBindings = {
  prisma: PrismaClient;
  redis: Redis;
  queue: Queue;
  logger: Logger;
  env: ReturnType<typeof loadEnv>;
  cron: CronManager;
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
