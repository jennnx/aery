import type { AppBindings } from '$/core/types';
import type { PrismaClient } from '$/generated/prisma/client';
import type { Redis } from 'ioredis';
import type { Queue } from 'bullmq';
import type { Logger } from 'pino';
import { vi } from 'vitest';
import { loadEnv } from '$/core/env';
import type { CronManager } from '$/core/cron';

type MockBindingsOptions = {
  prisma?: Partial<PrismaClient>;
  redis?: Partial<Redis>;
  queue?: Partial<Queue>;
  logger?: Partial<Logger>;
  env?: Partial<ReturnType<typeof loadEnv>>;
};

export function createMockBindings(
  options: MockBindingsOptions = {}
): AppBindings {
  const defaultEnv = {
    ...loadEnv(),
    NODE_ENV: 'test' as const,
    ...options.env,
  };

  const mockPrisma = {
    $connect: vi.fn().mockResolvedValue(undefined),
    $disconnect: vi.fn().mockResolvedValue(undefined),
    $transaction: vi.fn(),
    ...options.prisma,
  } as unknown as PrismaClient;

  const mockRedis = {
    connect: vi.fn().mockResolvedValue(undefined),
    disconnect: vi.fn().mockResolvedValue(undefined),
    get: vi.fn(),
    set: vi.fn(),
    del: vi.fn(),
    expire: vi.fn(),
    ...options.redis,
  } as unknown as Redis;

  const mockQueue = {
    add: vi.fn().mockResolvedValue({ id: 'mock-job-id' }),
    process: vi.fn(),
    close: vi.fn().mockResolvedValue(undefined),
    ...options.queue,
  } as unknown as Queue;

  const mockLogger = {
    info: vi.fn(),
    error: vi.fn(),
    warn: vi.fn(),
    debug: vi.fn(),
    fatal: vi.fn(),
    child: vi.fn().mockReturnThis(),
    ...options.logger,
  } as unknown as Logger;

  const mockCron = {
    register: vi.fn(),
    start: vi.fn(),
    stop: vi.fn(),
    jobs: new Map(),
    logger: mockLogger,
    validate: vi.fn(),
  } as unknown as CronManager;

  return {
    prisma: mockPrisma,
    redis: mockRedis,
    queue: mockQueue,
    logger: mockLogger,
    env: { ...defaultEnv, ...options.env },
    cron: mockCron,
  };
}
