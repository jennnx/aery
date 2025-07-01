import { createMockBindings } from '$/../test/helpers';
import { createApp } from '$/app';
import type { AppBindings } from '$/core/app/types';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from '../auth.service';

// Mock AuthService at module level
vi.mock('../auth.service');

describe('Auth Routes', () => {
  let app: ReturnType<typeof createApp>['app'];
  let mockBindings: AppBindings;
  let mockAuthService: {
    getLoginUrl: ReturnType<typeof vi.fn>;
    handleCallback: ReturnType<typeof vi.fn>;
    logOut: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    vi.clearAllMocks();

    // Create mock bindings
    mockBindings = createMockBindings();

    // Set up AuthService mock
    mockAuthService = {
      getLoginUrl: vi.fn(),
      handleCallback: vi.fn(),
      logOut: vi.fn(),
    };

    vi.mocked(AuthService).mockImplementation(
      () => mockAuthService as unknown as AuthService
    );

    // Create app with mock bindings
    const { app: testApp } = createApp(mockBindings);
    app = testApp;
  });

  describe('GET /auth/login', () => {
    it('should redirect to login URL with empty redirectTo when no query param', async () => {
      const mockLoginUrl = 'https://auth.workos.com/login?client_id=test';
      mockAuthService.getLoginUrl.mockReturnValue(mockLoginUrl);

      const res = await app.request('/auth/login', {
        method: 'GET',
      });

      expect(res.status).toBe(302);
      expect(res.headers.get('Location')).toBe(mockLoginUrl);
      expect(mockAuthService.getLoginUrl).toHaveBeenCalledWith('');
    });

    it('should redirect to login URL with provided redirect_uri', async () => {
      const mockLoginUrl =
        'https://auth.workos.com/login?redirect_to=dashboard';
      const redirectPath = '/dashboard';
      const fullRedirectUri = `${mockBindings.env.AERY_CLIENT_URL}${redirectPath}`;
      mockAuthService.getLoginUrl.mockReturnValue(mockLoginUrl);

      const res = await app.request(
        `/auth/login?redirect_uri=${encodeURIComponent(redirectPath)}`,
        {
          method: 'GET',
        }
      );

      expect(res.status).toBe(302);
      expect(res.headers.get('Location')).toBe(mockLoginUrl);
      expect(mockAuthService.getLoginUrl).toHaveBeenCalledWith(fullRedirectUri);
    });

    it('should handle service errors gracefully', async () => {
      mockAuthService.getLoginUrl.mockImplementation(() => {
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
      mockAuthService.handleCallback.mockResolvedValue([true, redirectUrl]);

      const res = await app.request(
        '/auth/callback?code=test-code&state=test-state',
        {
          method: 'GET',
        }
      );

      expect(res.status).toBe(302);
      expect(res.headers.get('Location')).toBe(redirectUrl);
      expect(mockAuthService.handleCallback).toHaveBeenCalledWith(
        expect.objectContaining({
          req: expect.any(Object),
        })
      );
    });

    it('should return error response when callback fails', async () => {
      mockAuthService.handleCallback.mockResolvedValue([
        false,
        { code: 'AUTH_ERROR', message: 'Invalid callback', statusCode: 400 },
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
      mockAuthService.handleCallback.mockResolvedValue([
        false,
        {
          code: 'MISSING_CALLBACK_CODE',
          message: 'Missing callback code',
          statusCode: 400,
        },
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
      mockAuthService.logOut.mockResolvedValue([true, logoutUrl]);

      const res = await app.request('/auth/logout', {
        method: 'GET',
        headers: {
          Cookie: 'wos-session=test-session',
        },
      });

      expect(res.status).toBe(302);
      expect(res.headers.get('Location')).toBe(logoutUrl);
      expect(mockAuthService.logOut).toHaveBeenCalledWith(
        expect.objectContaining({
          req: expect.any(Object),
        })
      );
    });

    it('should return error when logout fails with ForbiddenError', async () => {
      mockAuthService.logOut.mockResolvedValue([
        false,
        { code: 'FORBIDDEN', message: 'Access denied', statusCode: 403 },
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
      mockAuthService.logOut.mockImplementation(() => {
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
