import { authRouter } from './modules/auth/auth.routes';
import { cors } from 'hono/cors';
import { contextMiddleware } from './middlewares/context';
import { loggerMiddleware } from './middlewares/logger';
import type { AppBindings } from './core/types';
import { healthRouter } from './modules/health/health.routes';
import { aery } from './core/factory';
import { errorHandler } from './middlewares/error';

// Convenience export for creating typed Hono apps
export function createApp(bindings: AppBindings) {
  const app = aery();

  // Global error handler (must be first)
  app.onError(errorHandler());

  // CORS middleware
  app.use(
    '*',
    cors({
      origin: origin => origin || '*',
      allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
      allowHeaders: ['Content-Type', 'Authorization', 'x-request-id'],
      exposeHeaders: ['x-request-id'],
    })
  );

  // Core middleware
  app.use('*', contextMiddleware(bindings)); // Inject dependencies
  app.use('*', loggerMiddleware()); // Request logging

  // Health check endpoint
  app.get('/health', c => {
    const logger = c.get('logger');
    logger.info({ requestId: c.get('requestId') }, 'Health check');

    return c.json({
      ok: true,
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
    });
  });

  // Protected API routes (auth required)
  // app.use('/api/*', authGuard())

  // TODO: Mount feature routers here
  app.route('/auth', authRouter);
  // app.route('/api/users', usersRouter)
  app.route('/api/health', healthRouter);

  // Catch-all 404
  app.notFound(c => {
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
          message: 'Route not found',
          requestId: c.get('requestId'),
        },
      },
      404
    );
  });

  return app;
}
