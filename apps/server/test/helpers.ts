import { aery } from '$/core/app/factory';
import type { AppBindings, AppContext } from '$/core/app/types';
import { loadEnv } from '$/core/infrastructure/env';
import type { WorkerService } from '$/core/jobs/worker';
import type { CronManager } from '$/core/scheduling/cron';
import type { PrismaClient } from '$/generated/prisma/client';
import { contextMiddleware } from '$/middlewares/context';
import { errorHandler } from '$/middlewares/error';
import type { PerplexityService } from '$/services/perplexity.service';
import type { MiddlewareHandler } from 'hono';
import type { Redis } from 'ioredis';
import type { Logger } from 'pino';
import { vi } from 'vitest';

type MockBindingsOptions = {
  prisma?: Partial<PrismaClient>;
  redis?: Partial<Redis>;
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
    on: vi.fn(),
    ...options.redis,
  } as unknown as Redis;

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

  const mockWorker = {
    start: vi.fn(),
    stop: vi.fn(),
  } as unknown as WorkerService;

  // Create a mock LanguageModel that satisfies the interface
  const createMockLanguageModel = () => ({
    specificationVersion: 'v1' as const,
    provider: 'mock',
    modelId: 'mock-model',
    defaultObjectGenerationMode: 'json' as const,
    supportsStructuredOutputs: true,
    doGenerate: vi.fn(),
    doStream: vi.fn(),
  });

  const mockLLMs = {
    openai: {
      'o4-mini': createMockLanguageModel(),
      o3: createMockLanguageModel(),
      'gpt-4.1-mini': createMockLanguageModel(),
    },
    google: {
      'gemini-2.0-flash-lite': createMockLanguageModel(),
      'gemini-2.0-flash': createMockLanguageModel(),
      'gemini-2.5-flash-preview-05-20': createMockLanguageModel(),
      'gemini-2.5-pro-preview-06-05': createMockLanguageModel(),
    },
    claude: {
      'claude-4-opus': createMockLanguageModel(),
      'claude-4-sonnet': createMockLanguageModel(),
    },
  };

  const mockPerplexity = {
    performResearch: vi.fn(),
  } as unknown as PerplexityService;

  return {
    prisma: mockPrisma,
    redis: mockRedis,
    logger: mockLogger,
    env: { ...defaultEnv, ...options.env },
    cron: mockCron,
    worker: mockWorker,
    llms: mockLLMs,
    perplexity: mockPerplexity,
  };
}

export function createMiddlewareTestApp(
  middleware: MiddlewareHandler<AppContext>,
  bindings: AppBindings
) {
  // Typed Hono app with our context
  const app = aery();
  // Global error handler (MUST be first)
  app.onError(errorHandler());
  // This step is necessary to get the context middleware to work. Virtually all middleware depends on some sort of context binding.
  // Be sure to mock and bindings you wish to test against.
  app.use('*', contextMiddleware(bindings));
  // The middleware you wish to test
  app.use(middleware);

  // Test route that exposes context variables for verification
  app.get('/test', c =>
    c.json({
      ok: true,
      context: {
        user: c.get('user') || null,
        sessionId: c.get('sessionId') || null,
        activeBusinessProfileId: c.get('activeBusinessProfileId') || null,
        requestId: c.get('requestId') || null,
      },
    })
  );

  // Return the app and bindings
  return { app, bindings };
}
