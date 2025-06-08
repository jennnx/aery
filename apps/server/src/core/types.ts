import type { PrismaClient } from '$/generated/prisma/client';
import type { Redis } from 'ioredis';
import type { Queue } from 'bullmq';
import type { Logger } from 'pino';
import type { loadEnv } from './env';
import type { User } from '$/generated/prisma/zod';
import type { AuthenticateWithSessionCookieSuccessResponse } from '@workos-inc/node';

export type AppBindings = {
  prisma: PrismaClient;
  redis: Redis;
  queue: Queue;
  logger: Logger;
  env: ReturnType<typeof loadEnv>;
};

export type AppVariables = {
  user: AuthenticateWithSessionCookieSuccessResponse;
  requestId: string;
};

export type AppContext = {
  Bindings: AppBindings;
  Variables: AppVariables & AppBindings;
};

export type { User };
