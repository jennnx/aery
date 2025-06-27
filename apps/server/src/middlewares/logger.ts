import type { AppContext } from '$/core/app/types';
import type { MiddlewareHandler } from 'hono';

export const loggerMiddleware = (): MiddlewareHandler<AppContext> => {
  return async (c, next) => {
    const logger = c.get('logger');
    const requestId = c.get('requestId');
    const start = Date.now();

    const logData = {
      requestId,
      method: c.req.method,
      path: c.req.path,
      query: c.req.query(),
      userAgent: c.req.header('user-agent'),
      ip: c.req.header('x-forwarded-for') || c.req.header('x-real-ip'),
    };

    logger.info({ ...logData, event: 'request.start' }, 'Request started');

    await next();

    const duration = Date.now() - start;
    const status = c.res.status;

    const level = status >= 500 ? 'error' : status >= 400 ? 'warn' : 'info';

    logger[level](
      {
        ...logData,
        event: 'request.end',
        status,
        duration,
      },
      `Request completed in ${duration}ms`
    );
  };
};
