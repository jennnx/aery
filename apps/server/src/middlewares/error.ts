import type { AppContext } from '$/core/app/types';
import { AppError, InternalError } from '$/core/infrastructure/errors';
import type { ErrorHandler } from 'hono';
import type { StatusCode } from 'hono/utils/http-status';
import { ZodError } from 'zod';

export const errorHandler = (): ErrorHandler<AppContext> => {
  return async (err, c) => {
    const logger = c.get('logger');
    const requestId = c.get('requestId');

    // Log error with request context
    const errorContext = {
      /**
       * NOTE: We MUST name the error object 'err'.
       * Pino applies special Error formatting (e.g. handling stack traces) for objects
       * with the key 'err'.
       */
      err,
      requestId,
      method: c.req.method,
      path: c.req.path,
      query: c.req.query(),
    };

    // We use console.error here instead of logger because config issues. If you can fix it please do
    if (process.env.VERBOSE_LOGS === 'true') {
      console.error(errorContext, 'Error');
    }

    if (err instanceof AppError) {
      if (err instanceof InternalError) {
        // For 500 errors, we don't want to leak the error message to the client
        // Instead, we should log the detailed error message
        logger.error(errorContext, 'Internal error');

        return c.json(
          {
            ok: false,
            error: {
              code: 'INTERNAL_ERROR',
              message: 'An unexpected error occurred',
              requestId,
            },
          },
          500
        );
      }

      logger.warn(errorContext, 'App error');
      c.status(err.statusCode as StatusCode);

      return c.json({
        ok: false,
        error: {
          code: err.code,
          message: err.message,
          requestId,
        },
      });
    }

    if (err instanceof ZodError) {
      logger.warn({ ...errorContext, errors: err.issues }, 'Validation error');
      return c.json(
        {
          ok: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid request data',
            details: err.issues,
            requestId,
          },
        },
        400
      );
    }
    logger.error(errorContext, 'Unhandled error');
    return c.json(
      {
        ok: false,
        error: {
          code: 'INTERNAL_ERROR',
          message: 'An unexpected error occurred',
          requestId,
        },
      },
      500
    );
  };
};
