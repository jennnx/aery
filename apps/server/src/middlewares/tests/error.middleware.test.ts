import { aery } from '$/core/app/factory';
import {
  AuthError,
  InternalError,
  NotFoundError,
} from '$/core/infrastructure/errors';
import { createMockBindings } from 'test/helpers';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ZodError } from 'zod';
import { contextMiddleware } from '../context';
import { errorHandler } from '../error';

describe('Error Middleware - errorHandler()', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should handle AppError with proper status code and error details', async () => {
    const bindings = createMockBindings();
    const app = aery()
      .onError(errorHandler())
      .use('*', contextMiddleware(bindings))
      .get('/test', () => {
        throw new NotFoundError('User');
      });

    const res = await app.request('/test');

    expect(res.status).toBe(404);
    const body = await res.json();
    expect(body).toMatchObject({
      ok: false,
      error: {
        code: 'NOT_FOUND',
        message: 'User not found',
        requestId: expect.any(String),
      },
    });

    // Verify warn-level logging for non-internal AppError
    expect(bindings.logger.warn).toHaveBeenCalledWith(
      {
        err: expect.any(NotFoundError),
        requestId: expect.any(String),
        method: 'GET',
        path: '/test',
        query: {},
      },
      'App error'
    );
  });

  it('should hide InternalError details from client response but log them', async () => {
    const bindings = createMockBindings();
    const app = aery()
      .onError(errorHandler())
      .use('*', contextMiddleware(bindings))
      .get('/test', () => {
        throw new InternalError(
          'Database connection failed with secret credentials'
        );
      });

    const res = await app.request('/test');

    expect(res.status).toBe(500);
    const body = await res.json();
    expect(body).toMatchObject({
      ok: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: 'An unexpected error occurred', // Generic message, not the actual error
        requestId: expect.any(String),
      },
    });

    // Verify error-level logging for InternalError with actual details
    expect(bindings.logger.error).toHaveBeenCalledWith(
      {
        err: expect.objectContaining({
          message: 'Database connection failed with secret credentials',
          code: 'INTERNAL_ERROR',
          statusCode: 500,
        }),
        requestId: expect.any(String),
        method: 'GET',
        path: '/test',
        query: {},
      },
      'Internal error'
    );

    // Verify warn was not called
    expect(bindings.logger.warn).not.toHaveBeenCalled();
  });

  it('should format ZodError validation errors with details array', async () => {
    const bindings = createMockBindings();
    const app = aery()
      .onError(errorHandler())
      .use('*', contextMiddleware(bindings))
      .get('/test', () => {
        // Create a real ZodError by parsing invalid data
        const { z } = require('zod');
        const schema = z.object({
          email: z.string(),
          password: z.string().min(8),
        });

        // This will throw a ZodError
        schema.parse({ email: 123, password: 'short' });
        return new Response('Should not reach here');
      });

    const res = await app.request('/test');

    expect(res.status).toBe(400);
    const body = await res.json();

    // Check basic structure first
    expect(body.ok).toBe(false);
    expect(body.error.code).toBe('VALIDATION_ERROR');
    expect(body.error.message).toBe('Invalid request data');
    expect(body.error.requestId).toBeDefined();
    expect(Array.isArray(body.error.details)).toBe(true);
    expect(body.error.details).toHaveLength(2);

    // Check first error detail (Zod v4 format)
    expect(body.error.details[0]).toMatchObject({
      code: 'invalid_type',
      expected: 'string',
      path: ['email'],
      message: 'Invalid input: expected string, received number',
    });

    // Check second error detail (Zod v4 format)
    expect(body.error.details[1]).toMatchObject({
      code: 'too_small',
      minimum: 8,
      origin: 'string',
      inclusive: true,
      path: ['password'],
      message: 'Too small: expected string to have >=8 characters',
    });

    // Verify warn-level logging for validation errors
    expect(bindings.logger.warn).toHaveBeenCalledWith(
      {
        err: expect.any(ZodError),
        requestId: expect.any(String),
        method: 'GET',
        path: '/test',
        query: {},
        errors: expect.arrayContaining([
          expect.objectContaining({
            code: 'invalid_type',
            path: ['email'],
          }),
          expect.objectContaining({
            code: 'too_small',
            path: ['password'],
          }),
        ]),
      },
      'Validation error'
    );
  });

  it('should treat unknown errors as 500 internal errors', async () => {
    const bindings = createMockBindings();
    const app = aery()
      .onError(errorHandler())
      .use('*', contextMiddleware(bindings))
      .get('/test', () => {
        throw new Error('Random unexpected error');
      });

    const res = await app.request('/test');

    expect(res.status).toBe(500);
    const body = await res.json();
    expect(body).toMatchObject({
      ok: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: 'An unexpected error occurred',
        requestId: expect.any(String),
      },
    });

    // Verify error-level logging for unknown errors
    expect(bindings.logger.error).toHaveBeenCalledWith(
      {
        err: expect.objectContaining({
          message: 'Random unexpected error',
        }),
        requestId: expect.any(String),
        method: 'GET',
        path: '/test',
        query: {},
      },
      'Unhandled error'
    );
  });

  it('should always include requestId in error responses', async () => {
    const bindings = createMockBindings();
    const app = aery()
      .onError(errorHandler())
      .use('*', contextMiddleware(bindings));

    // Define all routes upfront
    app.get('/test-custom-id', () => {
      throw new AuthError('Unauthorized');
    });

    app.get('/test-auto-id', () => {
      throw new AuthError('Unauthorized');
    });

    app.get('/app-error', () => {
      throw new NotFoundError('Item');
    });

    app.get('/internal-error', () => {
      throw new InternalError('Secret failure');
    });

    app.get('/zod-error', () => {
      // Create a real ZodError by parsing invalid data
      const { z } = require('zod');
      const schema = z.object({ field: z.string() });

      // This will throw a ZodError
      schema.parse({ field: 123 });
      return new Response('Should not reach here');
    });

    app.get('/unknown-error', () => {
      throw new Error('Unknown');
    });

    // Test with custom request ID header
    const customRes = await app.request('/test-custom-id', {
      headers: {
        'x-request-id': 'custom-request-123',
      },
    });

    const customBody = await customRes.json();
    expect(customBody.error.requestId).toBe('custom-request-123');

    // Test with auto-generated request ID
    const autoRes = await app.request('/test-auto-id');
    const autoBody = await autoRes.json();
    expect(autoBody.error.requestId).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/
    ); // UUID format

    // Verify all error types include requestId
    const errorPaths = [
      '/app-error',
      '/internal-error',
      '/zod-error',
      '/unknown-error',
    ];

    for (const path of errorPaths) {
      const res = await app.request(path);
      const body = await res.json();
      expect(body.error).toHaveProperty('requestId');
      expect(body.error.requestId).toBeTruthy();
    }
  });
});
