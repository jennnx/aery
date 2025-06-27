import { randomUUID } from 'node:crypto';
import type { AppBindings, AppContext } from '$/core/app/types';
import type { MiddlewareHandler } from 'hono';

export const contextMiddleware = (
  bindings: AppBindings
): MiddlewareHandler<AppContext> => {
  return async (c, next) => {
    // Inject all bindings into context
    c.set('prisma', bindings.prisma);
    c.set('redis', bindings.redis);
    c.set('logger', bindings.logger);
    c.set('env', bindings.env);
    c.set('cron', bindings.cron);
    c.set('worker', bindings.worker);
    c.set('llms', bindings.llms);

    // Set request ID
    const requestId = c.req.header('x-request-id') || randomUUID();
    c.set('requestId', requestId);

    await next();
  };
};
