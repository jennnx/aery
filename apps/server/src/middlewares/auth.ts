import type { MiddlewareHandler } from 'hono';
import type { AppContext } from '$/core/types';

export const authGuard = (): MiddlewareHandler<AppContext> => {
  return async (c, next) => {
    const logger = c.get('logger');

    // TODO: Implement authentication logic
    // For now, this is a stub that logs the request
    logger.info(
      {
        requestId: c.get('requestId'),
        path: c.req.path,
        event: 'auth.guard',
      },
      'Auth guard middleware called (stub implementation)'
    );

    // TODO: Extract and validate token
    // TODO: Set user in context: c.set('user', user)

    // For development, we'll pass through all requests
    // In production, uncomment the line below to require authentication:
    // throw new AuthError('Authentication required')

    await next();
  };
};
