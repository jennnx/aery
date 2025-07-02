import { createMockBindings } from '$/../test/helpers';
import { createApp } from '$/app';
import type { AppBindings } from '$/core/app/types';
import { AppError, ForbiddenError } from '$/core/infrastructure/errors';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from '../auth.service';

// Mock AuthService using Vitest's recommended class mocking pattern
vi.mock('../auth.service', () => {
  const AuthService = vi.fn();
  AuthService.prototype.getLoginUrl = vi.fn();
  AuthService.prototype.handleCallback = vi.fn();
  AuthService.prototype.logOut = vi.fn();
  return { AuthService };
});

describe('Auth Routes', () => {
  let app: ReturnType<typeof createApp>['app'];
  let mockBindings: AppBindings;

  beforeEach(() => {
    vi.clearAllMocks();

    // Create mock bindings
    mockBindings = createMockBindings();

    // Create app with mock bindings
    const { app: testApp } = createApp(mockBindings);
    app = testApp;
  });

  describe('GET /auth/login', () => {
    it('should redirect to login URL with empty redirectTo when no query param', async () => {
      const mockLoginUrl = 'https://auth.workos.com/login?client_id=test';
      vi.mocked(AuthService.prototype.getLoginUrl).mockReturnValue(
        mockLoginUrl
      );

      const res = await app.request('/auth/login', {
        method: 'GET',
      });

      expect(res.status).toBe(302);
      expect(res.headers.get('Location')).toBe(mockLoginUrl);
      expect(AuthService.prototype.getLoginUrl).toHaveBeenCalledWith('');
    });

    it('should redirect to login URL with provided redirect_uri', async () => {
      const mockLoginUrl =
        'https://auth.workos.com/login?redirect_to=dashboard';
      const redirectPath = '/dashboard';
      const fullRedirectUri = `${mockBindings.env.AERY_CLIENT_URL}${redirectPath}`;
      vi.mocked(AuthService.prototype.getLoginUrl).mockReturnValue(
        mockLoginUrl
      );

      const res = await app.request(
        `/auth/login?redirect_uri=${encodeURIComponent(redirectPath)}`,
        {
          method: 'GET',
        }
      );

      expect(res.status).toBe(302);
      expect(res.headers.get('Location')).toBe(mockLoginUrl);
      expect(AuthService.prototype.getLoginUrl).toHaveBeenCalledWith(
        fullRedirectUri
      );
    });

    it('should handle service errors gracefully', async () => {
      vi.mocked(AuthService.prototype.getLoginUrl).mockImplementation(() => {
        throw new Error('Service error');
      });

      const res = await app.request('/auth/login', {
        method: 'GET',
      });

      expect(res.status).toBe(500);
      const json = await res.json();
      expect(json).toMatchObject({
        ok: false,
        error: {
          code: 'INTERNAL_ERROR',
          message: 'An unexpected error occurred', // Error middleware sanitizes the message
        },
      });
    });
  });

  describe('GET /auth/callback', () => {
    it('should redirect to returned URL on successful callback', async () => {
      const redirectUrl = 'https://app.example.com/dashboard';
      vi.mocked(AuthService.prototype.handleCallback).mockResolvedValue([
        true,
        redirectUrl,
      ]);

      const res = await app.request(
        '/auth/callback?code=test-code&state=test-state',
        {
          method: 'GET',
        }
      );

      expect(res.status).toBe(302);
      expect(res.headers.get('Location')).toBe(redirectUrl);
      expect(AuthService.prototype.handleCallback).toHaveBeenCalledWith(
        expect.objectContaining({
          req: expect.any(Object),
        })
      );
    });

    it('should return error response when callback fails', async () => {
      vi.mocked(AuthService.prototype.handleCallback).mockResolvedValue([
        false,
        new AppError('AUTH_ERROR', 'Invalid callback', 400),
      ]);

      const res = await app.request('/auth/callback?code=test-code', {
        method: 'GET',
      });

      expect(res.status).toBe(400);
      const json = await res.json();
      expect(json).toMatchObject({
        ok: false,
        error: {
          code: 'AUTH_ERROR',
          message: 'Invalid callback',
        },
      });
    });

    it('should handle missing code parameter', async () => {
      vi.mocked(AuthService.prototype.handleCallback).mockResolvedValue([
        false,
        new AppError('MISSING_CALLBACK_CODE', 'Missing callback code', 400),
      ]);

      const res = await app.request('/auth/callback', {
        method: 'GET',
      });

      expect(res.status).toBe(400);
      const json = await res.json();
      expect(json).toMatchObject({
        ok: false,
        error: {
          code: 'MISSING_CALLBACK_CODE',
          message: 'Missing callback code',
        },
      });
    });
  });

  describe('GET /auth/logout', () => {
    it('should redirect to logout URL on successful logout', async () => {
      const logoutUrl = 'https://auth.workos.com/logout?return_to=app';
      vi.mocked(AuthService.prototype.logOut).mockResolvedValue([
        true,
        logoutUrl,
      ]);

      const res = await app.request('/auth/logout', {
        method: 'GET',
        headers: {
          Cookie: 'wos-session=test-session',
        },
      });

      expect(res.status).toBe(302);
      expect(res.headers.get('Location')).toBe(logoutUrl);
      expect(AuthService.prototype.logOut).toHaveBeenCalledWith(
        expect.objectContaining({
          req: expect.any(Object),
        })
      );
    });

    it('should return error when logout fails with ForbiddenError', async () => {
      vi.mocked(AuthService.prototype.logOut).mockResolvedValue([
        false,
        new ForbiddenError('Access denied'),
      ]);

      const res = await app.request('/auth/logout', {
        method: 'GET',
      });

      expect(res.status).toBe(403);
      const json = await res.json();
      expect(json).toMatchObject({
        ok: false,
        error: {
          code: 'FORBIDDEN',
          message: 'Access denied',
        },
      });
    });

    it('should handle service errors during logout', async () => {
      vi.mocked(AuthService.prototype.logOut).mockImplementation(() => {
        throw new Error('Logout service error');
      });

      const res = await app.request('/auth/logout', {
        method: 'GET',
        headers: {
          Cookie: 'wos-session=test-session',
        },
      });

      expect(res.status).toBe(500);
      const json = await res.json();
      expect(json).toMatchObject({
        ok: false,
        error: {
          code: 'INTERNAL_ERROR',
          message: 'An unexpected error occurred', // Error middleware sanitizes the message
        },
      });
    });
  });
});
