import { AuthError } from '$/core/infrastructure/errors';
import type { PrismaClient } from '$/generated/prisma/client';
import { createMiddlewareTestApp, createMockBindings } from 'test/helpers';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { authGuard } from '../auth';

describe('Auth Middleware - authGuard()', () => {
  beforeEach(() => {
    // Clear all mocks before each test
    vi.clearAllMocks();
  });

  describe('Session Cookie Validation', () => {
    it('should throw AuthError when no session cookie is provided', async () => {
      const { app } = createMiddlewareTestApp(
        authGuard(),
        createMockBindings()
      );
      const res = await app.request('/test', {
        method: 'GET',
      });
      expect(res.status).toBe(401);
      const body = await res.json();
      const err = new AuthError('Authentication required');
      expect(body).toMatchObject({
        ok: false,
        error: {
          code: err.code,
          message: err.message,
        },
      });
    });

    it('should throw AuthError when the session cookie is invalid', async () => {
      const { app } = createMiddlewareTestApp(
        authGuard(),
        createMockBindings()
      );
      const res = await app.request('/test', {
        method: 'GET',
        headers: { Cookie: 'wos-session=invalid' },
      });
      expect(res.status).toBe(401);
      const body = await res.json();
      const err = new AuthError('Session refresh failed');
      expect(body).toMatchObject({
        ok: false,
        error: {
          code: err.code,
          message: err.message,
        },
      });
    });

    it('should throw AuthError when the session cookie is empty', async () => {
      const { app } = createMiddlewareTestApp(
        authGuard(),
        createMockBindings()
      );
      const res = await app.request('/test', {
        method: 'GET',
        headers: { Cookie: 'wos-session=' },
      });
      expect(res.status).toBe(401);
      const body = await res.json();
      const err = new AuthError('Authentication required');
      expect(body).toMatchObject({
        ok: false,
        error: {
          code: err.code,
          message: err.message,
        },
      });
    });
  });

  describe('E2E Test Mode Authentication Bypass', () => {
    it('should throw AuthError when E2E test mode is enabled but no test-auth-user-id cookie is provided', async () => {
      const bindings = createMockBindings({
        env: {
          E2E_TEST_MODE: 'true',
        },
      });

      const { app } = createMiddlewareTestApp(authGuard(), bindings);
      const res = await app.request('/test', {
        method: 'GET',
      });
      expect(res.status).toBe(401);
      const body = await res.json();
      const err = new AuthError('Authentication required');
      expect(body).toMatchObject({
        ok: false,
        error: {
          code: err.code,
          message: err.message,
        },
      });
    });

    it('should throw AuthError when E2E test mode is enabled with non-existent user ID', async () => {
      const prismaOverrides = {
        user: {
          findUnique: vi.fn().mockResolvedValue(null),
        },
      } as unknown as Partial<PrismaClient>;

      const bindings = createMockBindings({
        env: {
          E2E_TEST_MODE: 'true',
        },
        prisma: prismaOverrides,
      });

      const { app } = createMiddlewareTestApp(authGuard(), bindings);
      const res = await app.request('/test', {
        method: 'GET',
        headers: { Cookie: 'test-auth-user-id=non-existent-user' },
      });
      expect(res.status).toBe(401);
      const body = await res.json();
      const err = new AuthError('Test user not found');
      expect(body).toMatchObject({
        ok: false,
        error: {
          code: err.code,
          message: err.message,
        },
      });

      // Verify prisma was called with the correct user ID
      expect(prismaOverrides.user?.findUnique).toHaveBeenCalledWith({
        where: { id: 'non-existent-user' },
      });
    });
  });
});
