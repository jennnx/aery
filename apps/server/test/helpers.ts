import { aery } from '$/core/app/factory';
import type { AppBindings, AppContext } from '$/core/app/types';
import { loadEnv } from '$/core/infrastructure/env';
import type { WorkerService } from '$/core/jobs/worker';
import type { CronManager } from '$/core/scheduling/cron';
import type { PrismaClient, User } from '$/generated/prisma/client';
import { contextMiddleware } from '$/middlewares/context';
import { errorHandler } from '$/middlewares/error';
import { loggerMiddleware } from '$/middlewares/logger';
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
      'gemini-2.5-flash-lite-preview-06-17': createMockLanguageModel(),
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

/**
 * Create an authenticated test app for testing protected routes
 * This bypasses the real authGuard and sets auth context directly
 *
 * IMPORTANT: If authGuard adds new fields, update this function!
 *
 * @param user - The authenticated user
 * @param activeBusinessProfileId - The active business profile ID
 * @param options - Optional session and request IDs
 * @returns App instance and bindings, ready for route mounting
 *
 * @example
 * ```typescript
 * import { createAuthenticatedTestApp } from 'test/helpers';
 * import quizIdeaRouter from '../quiz-idea.routes';
 *
 * const user = createTestUser();
 * const { app, bindings } = createAuthenticatedTestApp(user, 'profile-123');
 *
 * // Mount the routes you want to test
 * app.route('/api/quiz-idea', quizIdeaRouter);
 *
 * // Make requests
 * const res = await app.request('/api/quiz-idea');
 * ```
 */
export function createAuthenticatedTestApp(
  user: User,
  activeBusinessProfileId: string,
  options: {
    sessionId?: string;
    requestId?: string;
  } = {}
) {
  const bindings = createMockBindings();
  const { sessionId = 'test-session-123', requestId = 'test-request-123' } =
    options;

  const app = aery()
    // Global error handler (MUST be first)
    .onError(errorHandler())
    // Core middleware
    .use('*', contextMiddleware(bindings))
    .use('*', loggerMiddleware())
    // Mock auth middleware - sets the same context as authGuard
    .use('*', async (c, next) => {
      c.set('user', user);
      c.set('activeBusinessProfileId', activeBusinessProfileId);
      c.set('sessionId', sessionId);
      // requestId is already set by contextMiddleware, but allow override
      if (options.requestId) {
        c.set('requestId', requestId);
      }
      await next();
    })
    // Test route that exposes context for verification
    .get('/test', c =>
      c.json({
        ok: true,
        context: {
          user: c.get('user'),
          sessionId: c.get('sessionId'),
          activeBusinessProfileId: c.get('activeBusinessProfileId'),
          requestId: c.get('requestId'),
        },
      })
    );

  return { app, bindings };
}
