import type { MiddlewareHandler } from 'hono';
import type { AppBindings, AppContext } from '$/core/types';
import { randomUUID } from 'node:crypto';

export const contextMiddleware = (
  bindings: AppBindings
): MiddlewareHandler<AppContext> => {
  return async (c, next) => {
    // Inject all bindings into context
    c.set('prisma', bindings.prisma);
    c.set('redis', bindings.redis);
    c.set('queue', bindings.queue);
    c.set('logger', bindings.logger);
    c.set('env', bindings.env);
    c.set('cron', bindings.cron);

    // Set request ID
    const requestId = c.req.header('x-request-id') || randomUUID();
    c.set('requestId', requestId);

    await next();
  };
};
