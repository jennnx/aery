import type { ErrorHandler } from 'hono';
import { AppError, AuthError, InternalError } from '$/core/errors';
import type { AppContext } from '$/core/types';
import { ZodError } from 'zod';
import type { StatusCode } from 'hono/utils/http-status';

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

    if (err instanceof AppError) {
      if (err instanceof InternalError) {
        // For 500 errors, we don't want to leak the error message to the client
        // Instead, we should log the detailed error message
        logger.error(errorContext, 'Internal error');

        return c.json({
          ok: false,
          error: {
            code: 'INTERNAL_ERROR',
            message: 'An unexpected error occurred',
            requestId,
          },
        });
      }

      logger.warn(errorContext, 'App error');
      c.status(err.statusCode as StatusCode);

      if (err instanceof AuthError) {
        return c.redirect('/auth/login');
      }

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
      logger.warn({ ...errorContext, errors: err.errors }, 'Validation error');
      return c.json(
        {
          ok: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid request data',
            details: err.errors,
            requestId,
          },
        },
        400
      );
    }

    // Unknown errors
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
