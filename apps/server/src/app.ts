import { cors } from 'hono/cors';
import { aery } from './core/app/factory';
import type { AppBindings } from './core/app/types';
import { authGuard } from './middlewares/auth';
import { contextMiddleware } from './middlewares/context';
import { errorHandler } from './middlewares/error';
import { loggerMiddleware } from './middlewares/logger';
import authRouter from './modules/auth/auth.routes';
import businessProfileRouter from './modules/business-profile/business-profile.routes';
import { BusinessProfileService } from './modules/business-profile/business-profile.service';
import healthRouter from './modules/health/health.routes';
import quizIdeaRouter from './modules/quiz-idea/quiz-idea.routes';
import quizRouter from './modules/quiz/quiz.routes';
import testRouter from './modules/test/test.routes';

// Convenience export for creating typed Hono apps
export function createApp(bindings: AppBindings) {
  // IMPORTANT: As obnoxious as it is, we need to chain every single middleware and route here for the exported type inference to work
  const app = aery();
  const routes = app
    // Global error handler (MUST be first)
    .onError(errorHandler())
    // CORS middleware
    .use(
      '*',
      cors({
        origin: origin => origin || '*',
        allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
        allowHeaders: ['Content-Type', 'Authorization', 'x-request-id'],
        exposeHeaders: ['x-request-id'],
        credentials: true,
      })
    )
    // Core middleware
    .use('*', contextMiddleware(bindings))
    .use('*', loggerMiddleware())
    // Health check endpoint
    .get('/health', c => {
      const logger = c.get('logger');
      logger.info({ requestId: c.get('requestId') }, 'Health check');
      return c.json({
        ok: true,
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
      });
    })
    // Test routes (must be before auth guard)
    .route('/test', testRouter)
    // Protected API routes (auth required)
    .use('/api/*', authGuard())
    /**
     * NOTE: All routes and paths must come *after* all middleware.
     * Hono cannot correctly infer any types if they are defined before middleware.
     */
    // Auth-related routes (unauthenticated)
    // * Note: This route does *not* use the authGuard middleware. See comment above.
    .route('/auth', authRouter)
    // One-off endpoint to get the current user. Prefer to use routers below
    .get('/api/me', async c => {
      const user = c.get('user');
      const sessionId = c.get('sessionId');
      const activeBusinessProfileId = c.get('activeBusinessProfileId');
      const profileService = new BusinessProfileService(
        c.get('prisma'),
        c.get('logger'),
        c.get('redis')
      );
      const businessProfiles = await profileService.findAllIdAndNames(user.id);
      return c.json({
        user,
        sessionId,
        activeBusinessProfileId,
        businessProfiles,
      });
    })
    // Mount feature routers here
    .route('/api/health', healthRouter)
    .route('/api/business-profile', businessProfileRouter)
    .route('/api/quiz-idea', quizIdeaRouter)
    .route('/api/quiz', quizRouter)
    // Catch-all 404
    .notFound(c => {
      const logger = c.get('logger');
      logger.warn(
        {
          requestId: c.get('requestId'),
          path: c.req.path,
          method: c.req.method,
        },
        'Route not found'
      );

      return c.json(
        {
          ok: false,
          error: {
            code: 'NOT_FOUND',
            message: 'not found',
            requestId: c.get('requestId'),
          },
        },
        404
      );
    });

  if (bindings.env.E2E_TEST_MODE === 'true') {
    console.log('🧪 E2E Test Mode enabled. Test routes are available.');
  }

  return { app, routes };
}
