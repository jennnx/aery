import { createMockBindings } from '$/../test/helpers';
import type { AppBindings } from '$/core/app/types';
import { ForbiddenError, InternalError } from '$/core/infrastructure/errors';
import type { PrismaClient } from '$/generated/prisma/client';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from '../auth.service';
import {
  createMockBusinessProfileService,
  createMockContext,
  createMockPrismaUser,
  createMockWorkOS,
  createMockWorkOSUser,
} from './auth.test-utils';

// Module-level mocks
const mockWorkOS = createMockWorkOS();
const mockBusinessProfileService = createMockBusinessProfileService();

vi.mock('@workos-inc/node', () => ({
  WorkOS: vi.fn().mockImplementation(() => mockWorkOS),
}));

vi.mock('$/modules/business-profile/business-profile.service', () => ({
  BusinessProfileService: vi
    .fn()
    .mockImplementation(() => mockBusinessProfileService),
}));

vi.mock('hono/cookie', () => ({
  getCookie: vi.fn(),
  setCookie: vi.fn(),
  deleteCookie: vi.fn(),
}));

describe('AuthService', () => {
  let service: AuthService;
  let bindings: AppBindings;

  beforeEach(() => {
    vi.clearAllMocks();
    // Provide a minimally-typed Prisma `user` delegate stub that Vitest can mock.
    // We cast the override to `Partial<PrismaClient>` so we do not widen the
    // type to `any`, while still satisfying the `createMockBindings` signature.
    const prismaOverrides = {
      user: {
        findUnique: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
      },
    } as unknown as Partial<PrismaClient>;

    bindings = createMockBindings({ prisma: prismaOverrides });

    // Create service instance
    service = new AuthService(
      bindings.logger,
      bindings.env,
      bindings.prisma,
      bindings.redis
    );
  });

  describe('getLoginUrl', () => {
    it('should generate WorkOS authorization URL with empty redirectTo', () => {
      const mockUrl = 'https://auth.workos.com/sso/authorize?client_id=test';
      mockWorkOS.userManagement.getAuthorizationUrl.mockReturnValue(mockUrl);

      const result = service.getLoginUrl('');

      expect(
        mockWorkOS.userManagement.getAuthorizationUrl
      ).toHaveBeenCalledWith({
        provider: 'authkit',
        clientId: bindings.env.WORKOS_CLIENT_ID,
        redirectUri: '',
        state: JSON.stringify({ redirectTo: '' }),
      });
      expect(result).toBe(mockUrl);
    });

    it('should generate WorkOS authorization URL with non-empty redirectTo', () => {
      const mockUrl =
        'https://auth.workos.com/sso/authorize?client_id=test&redirect_uri=dashboard';
      const redirectTo = 'https://app.example.com/dashboard';
      mockWorkOS.userManagement.getAuthorizationUrl.mockReturnValue(mockUrl);

      const result = service.getLoginUrl(redirectTo);

      expect(
        mockWorkOS.userManagement.getAuthorizationUrl
      ).toHaveBeenCalledWith({
        provider: 'authkit',
        clientId: bindings.env.WORKOS_CLIENT_ID,
        redirectUri: '',
        state: JSON.stringify({ redirectTo }),
      });
      expect(result).toBe(mockUrl);
    });

    it('should always pass empty string as redirectUri to WorkOS', () => {
      const mockUrl = 'https://auth.workos.com/sso/authorize';
      mockWorkOS.userManagement.getAuthorizationUrl.mockReturnValue(mockUrl);

      service.getLoginUrl('https://app.example.com/some-path');

      expect(
        mockWorkOS.userManagement.getAuthorizationUrl
      ).toHaveBeenCalledWith(
        expect.objectContaining({
          redirectUri: '',
        })
      );
    });
  });

  describe('handleCallback', () => {
    it('should return error when code is missing', async () => {
      const mockContext = createMockContext({
        query: { code: undefined },
      });

      const [ok, result] = await service.handleCallback(mockContext);

      expect(ok).toBe(false);
      expect(result).toMatchObject({
        code: 'MISSING_CALLBACK_CODE',
        message: 'Missing callback code',
        statusCode: 400,
      });
    });

    it('should return error when WorkOS authentication fails', async () => {
      const mockContext = createMockContext({
        query: { code: 'test-code' },
      });
      const mockError = new Error('Authentication failed');
      mockWorkOS.userManagement.authenticateWithCode.mockRejectedValue(
        mockError
      );

      const [ok, result] = await service.handleCallback(mockContext);

      expect(ok).toBe(false);
      expect(result).toBeInstanceOf(InternalError);
      expect(result).toMatchObject({
        code: 'INTERNAL_ERROR',
        message: 'Authentication failed',
        statusCode: 500,
      });
      expect(
        mockWorkOS.userManagement.authenticateWithCode
      ).toHaveBeenCalledWith({
        clientId: bindings.env.WORKOS_CLIENT_ID,
        code: 'test-code',
        session: {
          sealSession: true,
          cookiePassword: bindings.env.WORKOS_COOKIE_PASSWORD,
        },
      });
    });

    it('should create new user when user does not exist', async () => {
      const mockContext = createMockContext({
        query: {
          code: 'test-code',
          state: '{"redirectTo":"http://localhost:5173/dashboard"}',
        },
      });
      const mockWorkOSUser = createMockWorkOSUser();
      const mockPrismaUser = createMockPrismaUser();

      mockWorkOS.userManagement.authenticateWithCode.mockResolvedValue({
        sealedSession: 'sealed-session-token',
        user: mockWorkOSUser,
      });

      vi.mocked(bindings.prisma.user).findUnique.mockResolvedValue(null);
      vi.mocked(bindings.prisma.user).create.mockResolvedValue(mockPrismaUser);
      mockWorkOS.userManagement.updateUser.mockResolvedValue({ success: true });
      mockBusinessProfileService.findOrCreateForUser.mockResolvedValue([
        true,
        { id: 'profile-123' },
      ]);

      const [ok, result] = await service.handleCallback(mockContext);

      expect(ok).toBe(true);
      expect(result).toBe('http://localhost:5173/dashboard');
      expect(setCookie).toHaveBeenCalledWith(
        mockContext,
        'wos-session',
        'sealed-session-token',
        {
          path: '/',
          httpOnly: true,
          secure: true,
          sameSite: 'lax',
        }
      );
      expect(vi.mocked(bindings.prisma.user).create).toHaveBeenCalledWith({
        data: {
          workosId: mockWorkOSUser.id,
          firstName: mockWorkOSUser.firstName,
          lastName: mockWorkOSUser.lastName,
          email: mockWorkOSUser.email,
        },
      });
      expect(mockWorkOS.userManagement.updateUser).toHaveBeenCalledWith({
        userId: mockWorkOSUser.id,
        externalId: mockPrismaUser.id,
      });
    });

    it('should update existing user when user data has changed', async () => {
      const mockContext = createMockContext({
        query: { code: 'test-code' },
      });
      const mockWorkOSUser = createMockWorkOSUser({
        email: 'updated@example.com',
        firstName: 'Updated',
        lastName: 'Name',
      });
      const mockExistingUser = createMockPrismaUser({
        email: 'old@example.com',
        firstName: 'Old',
        lastName: 'Name',
      });

      mockWorkOS.userManagement.authenticateWithCode.mockResolvedValue({
        sealedSession: 'sealed-session-token',
        user: mockWorkOSUser,
      });

      vi.mocked(bindings.prisma.user).findUnique.mockResolvedValue(
        mockExistingUser
      );
      vi.mocked(bindings.prisma.user).update.mockResolvedValue({
        ...mockExistingUser,
        email: mockWorkOSUser.email,
        firstName: mockWorkOSUser.firstName,
      });

      const [ok, result] = await service.handleCallback(mockContext);

      expect(ok).toBe(true);
      expect(result).toBe(`${bindings.env.AERY_CLIENT_URL}/`);
      expect(vi.mocked(bindings.prisma.user).update).toHaveBeenCalledWith({
        where: { id: mockExistingUser.id },
        data: {
          firstName: mockWorkOSUser.firstName,
          lastName: mockWorkOSUser.lastName,
          email: mockWorkOSUser.email,
          profilePictureUrl: mockWorkOSUser.profilePictureUrl,
        },
      });
      expect(vi.mocked(bindings.prisma.user).create).not.toHaveBeenCalled();
      expect(
        mockBusinessProfileService.findOrCreateForUser
      ).not.toHaveBeenCalled();
    });

    it('should set cookie and redirect to default URL when no state provided', async () => {
      const mockContext = createMockContext({
        query: { code: 'test-code' },
      });
      const mockWorkOSUser = createMockWorkOSUser();

      mockWorkOS.userManagement.authenticateWithCode.mockResolvedValue({
        sealedSession: 'sealed-session-token',
        user: mockWorkOSUser,
      });

      vi.mocked(bindings.prisma.user).findUnique.mockResolvedValue(
        createMockPrismaUser()
      );

      const [ok, result] = await service.handleCallback(mockContext);

      expect(ok).toBe(true);
      expect(result).toBe(`${bindings.env.AERY_CLIENT_URL}/`);
      expect(setCookie).toHaveBeenCalledWith(
        mockContext,
        'wos-session',
        'sealed-session-token',
        {
          path: '/',
          httpOnly: true,
          secure: true,
          sameSite: 'lax',
        }
      );
    });

    it('should redirect to URL from state when valid', async () => {
      const mockContext = createMockContext({
        query: {
          code: 'test-code',
          state: JSON.stringify({
            redirectTo: 'https://app.example.com/settings',
          }),
        },
      });
      const mockWorkOSUser = createMockWorkOSUser();

      mockWorkOS.userManagement.authenticateWithCode.mockResolvedValue({
        sealedSession: 'sealed-session-token',
        user: mockWorkOSUser,
      });

      vi.mocked(bindings.prisma.user).findUnique.mockResolvedValue(
        createMockPrismaUser()
      );

      const [ok, result] = await service.handleCallback(mockContext);

      expect(ok).toBe(true);
      expect(result).toBe('https://app.example.com/settings');
    });

    it('should redirect to default URL when state has invalid JSON', async () => {
      const mockContext = createMockContext({
        query: {
          code: 'test-code',
          state: 'invalid-json',
        },
      });
      const mockWorkOSUser = createMockWorkOSUser();

      mockWorkOS.userManagement.authenticateWithCode.mockResolvedValue({
        sealedSession: 'sealed-session-token',
        user: mockWorkOSUser,
      });

      vi.mocked(bindings.prisma.user).findUnique.mockResolvedValue(
        createMockPrismaUser()
      );

      const [ok, result] = await service.handleCallback(mockContext);

      expect(ok).toBe(true);
      expect(result).toBe(`${bindings.env.AERY_CLIENT_URL}/`);
    });

    it('should redirect to default URL when redirectTo is not a valid URL', async () => {
      const mockContext = createMockContext({
        query: {
          code: 'test-code',
          state: JSON.stringify({ redirectTo: 'not-a-url' }),
        },
      });
      const mockWorkOSUser = createMockWorkOSUser();

      mockWorkOS.userManagement.authenticateWithCode.mockResolvedValue({
        sealedSession: 'sealed-session-token',
        user: mockWorkOSUser,
      });

      vi.mocked(bindings.prisma.user).findUnique.mockResolvedValue(
        createMockPrismaUser()
      );

      const [ok, result] = await service.handleCallback(mockContext);

      expect(ok).toBe(true);
      expect(result).toBe(`${bindings.env.AERY_CLIENT_URL}/`);
    });

    it('should still succeed when business profile creation fails for new user', async () => {
      const mockContext = createMockContext({
        query: { code: 'test-code' },
      });
      const mockWorkOSUser = createMockWorkOSUser();
      const mockPrismaUser = createMockPrismaUser();

      mockWorkOS.userManagement.authenticateWithCode.mockResolvedValue({
        sealedSession: 'sealed-session-token',
        user: mockWorkOSUser,
      });

      // Ensure this is a NEW user scenario
      vi.mocked(bindings.prisma.user).findUnique.mockResolvedValue(null);
      vi.mocked(bindings.prisma.user).create.mockResolvedValue(mockPrismaUser);
      mockWorkOS.userManagement.updateUser.mockResolvedValue({ success: true });

      // Simulate business profile creation failure by throwing
      mockBusinessProfileService.findOrCreateForUser.mockRejectedValue(
        new Error('Failed to create business profile')
      );

      const [ok, result] = await service.handleCallback(mockContext);

      expect(ok).toBe(true);
      expect(result).toBe(`${bindings.env.AERY_CLIENT_URL}/`);
      expect(bindings.logger.error).toHaveBeenCalledWith(
        { userId: mockPrismaUser.id },
        'Failed to find or create initial business profile'
      );
    });
  });

  describe('logOut', () => {
    it('should return ForbiddenError when no session cookie exists', async () => {
      const mockContext = createMockContext();
      vi.mocked(getCookie).mockReturnValue(undefined);

      const [ok, result] = await service.logOut(mockContext);

      expect(ok).toBe(false);
      expect(result).toBeInstanceOf(ForbiddenError);
      expect(getCookie).toHaveBeenCalledWith(mockContext, 'wos-session');
    });

    it('should return ForbiddenError when session is not authenticated', async () => {
      const mockContext = createMockContext();
      const mockSession = {
        authenticate: vi.fn().mockResolvedValue({ authenticated: false }),
        getLogoutUrl: vi.fn(),
      };

      vi.mocked(getCookie).mockReturnValue('invalid-session-cookie');
      mockWorkOS.userManagement.loadSealedSession.mockReturnValue(mockSession);

      const [ok, result] = await service.logOut(mockContext);

      expect(ok).toBe(false);
      expect(result).toBeInstanceOf(ForbiddenError);
      expect(mockWorkOS.userManagement.loadSealedSession).toHaveBeenCalledWith({
        sessionData: 'invalid-session-cookie',
        cookiePassword: bindings.env.WORKOS_COOKIE_PASSWORD,
      });
    });

    it('should successfully logout and return logout URL', async () => {
      const mockContext = createMockContext();
      const mockLogoutUrl = 'https://auth.workos.com/logout?return_to=app';
      const mockSession = {
        authenticate: vi.fn().mockResolvedValue({
          authenticated: true,
          sessionId: 'session-123',
        }),
        getLogoutUrl: vi.fn().mockResolvedValue(mockLogoutUrl),
      };

      vi.mocked(getCookie).mockReturnValue('valid-session-cookie');
      mockWorkOS.userManagement.loadSealedSession.mockReturnValue(mockSession);

      const [ok, result] = await service.logOut(mockContext);

      expect(ok).toBe(true);
      expect(result).toBe(mockLogoutUrl);
      expect(deleteCookie).toHaveBeenCalledWith(mockContext, 'wos-session');
      expect(mockBusinessProfileService.clearActive).toHaveBeenCalledWith(
        'session-123'
      );
    });

    it('should handle logout even if business profile clear fails', async () => {
      const mockContext = createMockContext();
      const mockLogoutUrl = 'https://auth.workos.com/logout';
      const mockSession = {
        authenticate: vi.fn().mockResolvedValue({
          authenticated: true,
          sessionId: 'session-123',
        }),
        getLogoutUrl: vi.fn().mockResolvedValue(mockLogoutUrl),
      };

      vi.mocked(getCookie).mockReturnValue('valid-session-cookie');
      mockWorkOS.userManagement.loadSealedSession.mockReturnValue(mockSession);
      mockBusinessProfileService.clearActive.mockRejectedValue(
        new Error('Redis error')
      );

      const [ok, result] = await service.logOut(mockContext);

      expect(ok).toBe(true);
      expect(result).toBe(mockLogoutUrl);
      expect(deleteCookie).toHaveBeenCalledWith(mockContext, 'wos-session');
      expect(bindings.logger.warn).toHaveBeenCalledWith(
        { sessionId: 'session-123' },
        'Failed to clear active business profile during logout'
      );
    });
  });

  describe('handleCallback - WorkOS sync error', () => {
    it('should continue login flow when WorkOS updateUser fails for new user', async () => {
      const mockContext = createMockContext({
        query: { code: 'test-code' },
      });
      const mockWorkOSUser = createMockWorkOSUser();
      const mockPrismaUser = createMockPrismaUser();

      mockWorkOS.userManagement.authenticateWithCode.mockResolvedValue({
        sealedSession: 'sealed-session-token',
        user: mockWorkOSUser,
      });

      vi.mocked(bindings.prisma.user).findUnique.mockResolvedValue(null);
      vi.mocked(bindings.prisma.user).create.mockResolvedValue(mockPrismaUser);

      // Simulate WorkOS updateUser failure
      const updateError = new Error('WorkOS API error');
      mockWorkOS.userManagement.updateUser.mockRejectedValue(updateError);
      mockBusinessProfileService.findOrCreateForUser.mockResolvedValue([
        true,
        { id: 'profile-123' },
      ]);

      const [ok, result] = await service.handleCallback(mockContext);

      expect(ok).toBe(true);
      expect(result).toBe(`${bindings.env.AERY_CLIENT_URL}/`);
      expect(bindings.logger.error).toHaveBeenCalledWith(
        {
          error: expect.any(InternalError),
          userId: mockWorkOSUser.id,
          externalId: mockPrismaUser.id,
        },
        'Failed to sync user external ID to WorkOS - user can still log in'
      );
      // Verify user creation and profile creation still happened
      expect(vi.mocked(bindings.prisma.user).create).toHaveBeenCalled();
      expect(mockBusinessProfileService.findOrCreateForUser).toHaveBeenCalled();
    });
  });
});
