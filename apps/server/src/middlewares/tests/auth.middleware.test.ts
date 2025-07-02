import { AuthError } from '$/core/infrastructure/errors';
import type { PrismaClient } from '$/generated/prisma/client';
import {
  createMockSession,
  createMockWorkOS,
} from '$/modules/auth/tests/auth.test-utils';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import { createMiddlewareTestApp, createMockBindings } from 'test/helpers';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { authGuard } from '../auth';

// Module-level mocks
const mockWorkOS = createMockWorkOS();
const mockSession = createMockSession();

vi.mock('@workos-inc/node', () => ({
  WorkOS: vi.fn().mockImplementation(() => mockWorkOS),
}));

vi.mock('hono/cookie', () => ({
  getCookie: vi.fn(),
  setCookie: vi.fn(),
  deleteCookie: vi.fn(),
}));

describe('Auth Middleware - authGuard()', () => {
  beforeEach(() => {
    // Clear all mocks before each test
    vi.clearAllMocks();

    // Set up WorkOS to return mock session by default
    mockWorkOS.userManagement.loadSealedSession.mockReturnValue(mockSession);
  });

  describe('Session Cookie Validation', () => {
    it('should throw AuthError when no session cookie is provided', async () => {
      // Mock getCookie to return undefined for no cookie
      vi.mocked(getCookie).mockReturnValue(undefined);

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
      // Mock getCookie to return invalid session
      vi.mocked(getCookie).mockImplementation((_c, name) => {
        if (name === 'wos-session') return 'invalid';
        return undefined;
      });

      // Mock session authenticate to fail (triggering refresh attempt)
      mockSession.authenticate.mockResolvedValue({
        authenticated: false,
        reason: 'session_expired',
      });

      // Mock refresh to fail
      mockSession.refresh.mockRejectedValue(new Error('Refresh failed'));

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
      // Mock getCookie to return undefined for empty cookie
      vi.mocked(getCookie).mockReturnValue(undefined);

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
      // Mock getCookie to return undefined for both cookies
      vi.mocked(getCookie).mockReturnValue(undefined);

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
      // Mock getCookie to return test user ID for E2E mode
      vi.mocked(getCookie).mockImplementation((_c, name) => {
        if (name === 'test-auth-user-id') return 'non-existent-user';
        return undefined;
      });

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

  describe('WorkOS Session Authentication', () => {
    it('should authenticate successfully with valid session cookie', async () => {
      // Mock getCookie to return valid session
      vi.mocked(getCookie).mockImplementation((_c, name) => {
        if (name === 'wos-session') return 'valid-session-token';
        return undefined;
      });

      // Mock session authenticate to succeed
      mockSession.authenticate.mockResolvedValue({
        authenticated: true,
        sessionId: 'session-123',
        user: {
          id: 'workos-user-123',
        },
      });

      // Create mock user and business profile
      const mockUser = {
        id: 'user-123',
        workosId: 'workos-user-123',
        email: 'test@example.com',
        firstName: 'Test',
        lastName: 'User',
        profilePictureUrl: null,
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date('2024-01-01'),
      };

      const mockBusinessProfile = {
        id: 'profile-123',
        name: 'Test Business',
        userId: 'user-123',
      };

      // Set up Redis mock to return active profile ID
      const redisMock = {
        getex: vi.fn().mockResolvedValue('profile-123'),
      };

      // Set up Prisma mocks
      const prismaOverrides = {
        user: {
          findUnique: vi.fn().mockResolvedValue(mockUser),
        },
        businessProfile: {
          findUnique: vi.fn().mockResolvedValue(mockBusinessProfile),
        },
      } as unknown as Partial<PrismaClient>;

      const bindings = createMockBindings({
        prisma: prismaOverrides,
        redis: redisMock,
      });

      const { app } = createMiddlewareTestApp(authGuard(), bindings);
      const res = await app.request('/test', {
        method: 'GET',
      });

      expect(res.status).toBe(200);
      const body = await res.json();

      // Verify response includes context
      expect(body).toMatchObject({
        ok: true,
        context: {
          user: {
            ...mockUser,
            createdAt: mockUser.createdAt.toISOString(),
            updatedAt: mockUser.updatedAt.toISOString(),
          },
          sessionId: 'session-123',
          activeBusinessProfileId: 'profile-123',
          requestId: expect.any(String),
        },
      });

      // Verify WorkOS was called correctly
      expect(mockWorkOS.userManagement.loadSealedSession).toHaveBeenCalledWith({
        sessionData: 'valid-session-token',
        cookiePassword: bindings.env.WORKOS_COOKIE_PASSWORD,
      });

      // Verify session authenticate was called
      expect(mockSession.authenticate).toHaveBeenCalled();

      // Verify user lookup
      expect(prismaOverrides.user?.findUnique).toHaveBeenCalledWith({
        where: { workosId: 'workos-user-123' },
      });

      // Verify Redis was called for active profile
      expect(redisMock.getex).toHaveBeenCalledWith(
        'session:session-123:activeProfileId',
        'EX',
        7 * 24 * 60 * 60
      );

      // Verify business profile lookup
      expect(prismaOverrides.businessProfile?.findUnique).toHaveBeenCalledWith({
        where: { id: 'profile-123', userId: 'user-123' },
      });
    });

    it('should refresh expired session and update cookie', async () => {
      // Mock getCookie to return valid session
      vi.mocked(getCookie).mockImplementation((_c, name) => {
        if (name === 'wos-session') return 'expired-session-token';
        return undefined;
      });

      // Mock session authenticate to fail with expired reason
      mockSession.authenticate.mockResolvedValue({
        authenticated: false,
        reason: 'session_expired',
      });

      // Mock successful refresh
      mockSession.refresh.mockResolvedValue({
        authenticated: true,
        sealedSession: 'new-sealed-session-token',
        sessionId: 'session-456',
        user: {
          id: 'workos-user-123',
        },
      });

      // Create mock user and business profile
      const mockUser = {
        id: 'user-123',
        workosId: 'workos-user-123',
        email: 'test@example.com',
        firstName: 'Test',
        lastName: 'User',
        profilePictureUrl: null,
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date('2024-01-01'),
      };

      const mockBusinessProfile = {
        id: 'profile-123',
        name: 'Test Business',
        userId: 'user-123',
      };

      // Set up Redis mock to return active profile ID
      const redisMock = {
        getex: vi.fn().mockResolvedValue('profile-123'),
      };

      // Set up Prisma mocks
      const prismaOverrides = {
        user: {
          findUnique: vi.fn().mockResolvedValue(mockUser),
        },
        businessProfile: {
          findUnique: vi.fn().mockResolvedValue(mockBusinessProfile),
        },
      } as unknown as Partial<PrismaClient>;

      const bindings = createMockBindings({
        prisma: prismaOverrides,
        redis: redisMock,
      });

      const { app } = createMiddlewareTestApp(authGuard(), bindings);
      const res = await app.request('/test', {
        method: 'GET',
      });

      expect(res.status).toBe(200);
      const body = await res.json();

      // Verify response includes context with refreshed session
      expect(body).toMatchObject({
        ok: true,
        context: {
          user: {
            ...mockUser,
            createdAt: mockUser.createdAt.toISOString(),
            updatedAt: mockUser.updatedAt.toISOString(),
          },
          sessionId: 'session-456',
          activeBusinessProfileId: 'profile-123',
          requestId: expect.any(String),
        },
      });

      // Verify refresh was called
      expect(mockSession.refresh).toHaveBeenCalledWith({
        cookiePassword: bindings.env.WORKOS_COOKIE_PASSWORD,
      });

      // Verify setCookie was called with new session
      expect(vi.mocked(setCookie)).toHaveBeenCalledWith(
        expect.any(Object),
        'wos-session',
        'new-sealed-session-token',
        {
          path: '/',
          httpOnly: true,
          secure: true,
          sameSite: 'lax',
        }
      );

      // Verify user and profile lookups still happened
      expect(prismaOverrides.user?.findUnique).toHaveBeenCalledWith({
        where: { workosId: 'workos-user-123' },
      });
    });

    it('should throw error when WorkOS user is not found in database', async () => {
      // Mock getCookie to return valid session
      vi.mocked(getCookie).mockImplementation((_c, name) => {
        if (name === 'wos-session') return 'valid-session-token';
        return undefined;
      });

      // Mock session authenticate to succeed
      mockSession.authenticate.mockResolvedValue({
        authenticated: true,
        sessionId: 'session-123',
        user: {
          id: 'workos-user-not-in-db',
        },
      });

      // Mock user lookup to return null (user not found)
      const prismaOverrides = {
        user: {
          findUnique: vi.fn().mockResolvedValue(null),
        },
      } as unknown as Partial<PrismaClient>;

      const bindings = createMockBindings({
        prisma: prismaOverrides,
      });

      const { app } = createMiddlewareTestApp(authGuard(), bindings);
      const res = await app.request('/test', {
        method: 'GET',
      });

      expect(res.status).toBe(401);
      const body = await res.json();
      const err = new AuthError('User not found');
      expect(body).toMatchObject({
        ok: false,
        error: {
          code: err.code,
          message: err.message,
        },
      });

      // Verify user lookup was attempted
      expect(prismaOverrides.user?.findUnique).toHaveBeenCalledWith({
        where: { workosId: 'workos-user-not-in-db' },
      });

      // Verify logger.error was called
      expect(bindings.logger.error).toHaveBeenCalledWith(
        {
          requestId: expect.any(String),
          workosId: 'workos-user-not-in-db',
        },
        'User not found, but authenticated via WorkOS'
      );
    });
  });

  describe('Business Profile Management', () => {
    it('should create business profile for user with no profiles', async () => {
      // Mock getCookie to return valid session
      vi.mocked(getCookie).mockImplementation((_c, name) => {
        if (name === 'wos-session') return 'valid-session-token';
        return undefined;
      });

      // Mock session authenticate to succeed
      mockSession.authenticate.mockResolvedValue({
        authenticated: true,
        sessionId: 'session-123',
        user: {
          id: 'workos-user-123',
        },
      });

      // Create mock user with no profiles
      const mockUser = {
        id: 'user-123',
        workosId: 'workos-user-123',
        email: 'newuser@example.com',
        firstName: 'New',
        lastName: 'User',
        profilePictureUrl: null,
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date('2024-01-01'),
      };

      const newBusinessProfile = {
        id: 'new-profile-123',
        name: "New's Business Profile",
        userId: 'user-123',
        businessOverview: null,
        category: null,
        idealCustomerProfile: [],
        productAndPricingSummary: null,
        brandVoiceTone: null,
        summary: {},
        isProfilingComplete: false,
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date('2024-01-01'),
      };

      // Set up Redis mock - no active profile initially
      const redisMock = {
        getex: vi.fn().mockResolvedValue(null),
        set: vi.fn().mockResolvedValue('OK'),
      };

      // Set up Prisma mocks
      const prismaOverrides = {
        user: {
          findUnique: vi.fn().mockResolvedValue(mockUser),
        },
        businessProfile: {
          findFirst: vi.fn().mockResolvedValue(null), // No existing profiles
          create: vi.fn().mockResolvedValue(newBusinessProfile),
        },
      } as unknown as Partial<PrismaClient>;

      const bindings = createMockBindings({
        prisma: prismaOverrides,
        redis: redisMock,
      });

      const { app } = createMiddlewareTestApp(authGuard(), bindings);
      const res = await app.request('/test', {
        method: 'GET',
      });

      expect(res.status).toBe(200);
      const body = await res.json();

      // Verify response includes context with new profile
      expect(body).toMatchObject({
        ok: true,
        context: {
          user: {
            ...mockUser,
            createdAt: mockUser.createdAt.toISOString(),
            updatedAt: mockUser.updatedAt.toISOString(),
          },
          sessionId: 'session-123',
          activeBusinessProfileId: 'new-profile-123',
          requestId: expect.any(String),
        },
      });

      // Verify business profile was searched for
      expect(prismaOverrides.businessProfile?.findFirst).toHaveBeenCalledWith({
        where: { userId: 'user-123' },
      });

      // Verify new profile was created
      expect(prismaOverrides.businessProfile?.create).toHaveBeenCalledWith({
        data: {
          name: "New's Business Profile",
          summary: {},
          userId: 'user-123',
        },
      });

      // Verify active profile was set in Redis
      expect(redisMock.set).toHaveBeenCalledWith(
        'session:session-123:activeProfileId',
        'new-profile-123',
        'EX',
        7 * 24 * 60 * 60
      );
    });

    it('should fallback to existing profile when active profile in Redis does not exist', async () => {
      // Mock getCookie to return valid session
      vi.mocked(getCookie).mockImplementation((_c, name) => {
        if (name === 'wos-session') return 'valid-session-token';
        return undefined;
      });

      // Mock session authenticate to succeed
      mockSession.authenticate.mockResolvedValue({
        authenticated: true,
        sessionId: 'session-123',
        user: {
          id: 'workos-user-123',
        },
      });

      // Create mock user
      const mockUser = {
        id: 'user-123',
        workosId: 'workos-user-123',
        email: 'test@example.com',
        firstName: 'Test',
        lastName: 'User',
        profilePictureUrl: null,
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date('2024-01-01'),
      };

      const existingBusinessProfile = {
        id: 'existing-profile-456',
        name: "Test's Business Profile",
        userId: 'user-123',
        businessOverview: null,
        category: null,
        idealCustomerProfile: [],
        productAndPricingSummary: null,
        brandVoiceTone: null,
        summary: {},
        isProfilingComplete: false,
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date('2024-01-01'),
      };

      // Set up Redis mock - returns non-existent profile ID
      const redisMock = {
        getex: vi.fn().mockResolvedValue('non-existent-profile-id'),
        set: vi.fn().mockResolvedValue('OK'),
      };

      // Set up Prisma mocks
      const prismaOverrides = {
        user: {
          findUnique: vi.fn().mockResolvedValue(mockUser),
        },
        businessProfile: {
          findUnique: vi.fn().mockResolvedValue(null), // Profile from Redis doesn't exist
          findFirst: vi.fn().mockResolvedValue(existingBusinessProfile), // But user has another profile
        },
      } as unknown as Partial<PrismaClient>;

      const bindings = createMockBindings({
        prisma: prismaOverrides,
        redis: redisMock,
      });

      const { app } = createMiddlewareTestApp(authGuard(), bindings);
      const res = await app.request('/test', {
        method: 'GET',
      });

      expect(res.status).toBe(200);
      const body = await res.json();

      // Verify response includes context with existing profile
      expect(body).toMatchObject({
        ok: true,
        context: {
          user: {
            ...mockUser,
            createdAt: mockUser.createdAt.toISOString(),
            updatedAt: mockUser.updatedAt.toISOString(),
          },
          sessionId: 'session-123',
          activeBusinessProfileId: 'existing-profile-456',
          requestId: expect.any(String),
        },
      });

      // Verify Redis was checked for active profile
      expect(redisMock.getex).toHaveBeenCalledWith(
        'session:session-123:activeProfileId',
        'EX',
        7 * 24 * 60 * 60
      );

      // Verify attempt to find the profile from Redis
      expect(prismaOverrides.businessProfile?.findUnique).toHaveBeenCalledWith({
        where: { id: 'non-existent-profile-id', userId: 'user-123' },
      });

      // Verify fallback to find any profile for user
      expect(prismaOverrides.businessProfile?.findFirst).toHaveBeenCalledWith({
        where: { userId: 'user-123' },
      });

      // Verify active profile was updated in Redis
      expect(redisMock.set).toHaveBeenCalledWith(
        'session:session-123:activeProfileId',
        'existing-profile-456',
        'EX',
        7 * 24 * 60 * 60
      );
    });
  });

  describe('Session Refresh Failures', () => {
    it('should throw error and delete cookie when refresh returns unauthenticated', async () => {
      // Mock getCookie to return valid session
      vi.mocked(getCookie).mockImplementation((_c, name) => {
        if (name === 'wos-session') return 'expired-session-token';
        return undefined;
      });

      // Mock session authenticate to fail with expired
      mockSession.authenticate.mockResolvedValue({
        authenticated: false,
        reason: 'session_expired',
      });

      // Mock refresh to return unauthenticated
      mockSession.refresh.mockResolvedValue({
        authenticated: false,
      });

      const bindings = createMockBindings();

      const { app } = createMiddlewareTestApp(authGuard(), bindings);
      const res = await app.request('/test', {
        method: 'GET',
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

      // Verify refresh was attempted
      expect(mockSession.refresh).toHaveBeenCalledWith({
        cookiePassword: bindings.env.WORKOS_COOKIE_PASSWORD,
      });

      // Verify cookie was deleted
      expect(vi.mocked(deleteCookie)).toHaveBeenCalledWith(
        expect.any(Object),
        'wos-session'
      );
    });

    it('should throw error and delete cookie when refresh returns no sealed session', async () => {
      // Mock getCookie to return valid session
      vi.mocked(getCookie).mockImplementation((_c, name) => {
        if (name === 'wos-session') return 'expired-session-token';
        return undefined;
      });

      // Mock session authenticate to fail with expired
      mockSession.authenticate.mockResolvedValue({
        authenticated: false,
        reason: 'session_expired',
      });

      // Mock refresh to return authenticated but no sealed session
      mockSession.refresh.mockResolvedValue({
        authenticated: true,
        sealedSession: undefined,
        sessionId: 'session-456',
        user: {
          id: 'workos-user-123',
        },
      });

      const bindings = createMockBindings();

      const { app } = createMiddlewareTestApp(authGuard(), bindings);
      const res = await app.request('/test', {
        method: 'GET',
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

      // Verify cookie was deleted
      expect(vi.mocked(deleteCookie)).toHaveBeenCalledWith(
        expect.any(Object),
        'wos-session'
      );
    });

    it('should throw error and delete cookie when refresh throws error', async () => {
      // Mock getCookie to return valid session
      vi.mocked(getCookie).mockImplementation((_c, name) => {
        if (name === 'wos-session') return 'expired-session-token';
        return undefined;
      });

      // Mock session authenticate to fail with expired
      mockSession.authenticate.mockResolvedValue({
        authenticated: false,
        reason: 'session_expired',
      });

      // Mock refresh to throw error
      mockSession.refresh.mockRejectedValue(new Error('Network error'));

      const bindings = createMockBindings();

      const { app } = createMiddlewareTestApp(authGuard(), bindings);
      const res = await app.request('/test', {
        method: 'GET',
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

      // Verify logger.error was called
      expect(bindings.logger.error).toHaveBeenCalledWith(
        {
          requestId: expect.any(String),
          error: expect.any(Error),
        },
        'Failed to refresh session'
      );

      // Verify cookie was deleted
      expect(vi.mocked(deleteCookie)).toHaveBeenCalledWith(
        expect.any(Object),
        'wos-session'
      );
    });
  });
});
