import { describe, expect, it } from 'vitest';
import {
  createFailedAuth,
  createFailedRefresh,
  createSessionCookie,
  createSuccessfulAuth,
  createSuccessfulRefresh,
  createTestAuthUserId,
} from './session.factory';

describe('Session Factory', () => {
  describe('createSuccessfulAuth', () => {
    it('should create a successful authentication result', () => {
      const auth = createSuccessfulAuth();

      expect(auth).toMatchObject({
        authenticated: true,
        sessionId: expect.stringMatching(/^session-[a-zA-Z0-9]{10}$/),
        user: {
          id: expect.stringMatching(/^workos-user-[a-zA-Z0-9]{16}$/),
        },
      });
    });

    it('should allow overrides', () => {
      const auth = createSuccessfulAuth({
        sessionId: 'custom-session',
        user: { id: 'custom-user' },
      });

      expect(auth.sessionId).toBe('custom-session');
      expect(auth.user?.id).toBe('custom-user');
    });
  });

  describe('createFailedAuth', () => {
    it('should create a failed authentication result with default reason', () => {
      const auth = createFailedAuth();

      expect(auth).toMatchObject({
        authenticated: false,
        reason: 'session_expired',
      });
      expect(auth.sessionId).toBeUndefined();
      expect(auth.user).toBeUndefined();
    });

    it('should allow custom reason', () => {
      const auth = createFailedAuth('no_session_cookie_provided');

      expect(auth.reason).toBe('no_session_cookie_provided');
    });
  });

  describe('createSuccessfulRefresh', () => {
    it('should create a successful refresh result', () => {
      const refresh = createSuccessfulRefresh();

      expect(refresh).toMatchObject({
        authenticated: true,
        sealedSession: expect.stringMatching(/^sealed-[a-zA-Z0-9]{32}$/),
        sessionId: expect.stringMatching(/^session-[a-zA-Z0-9]{10}$/),
        user: {
          id: expect.stringMatching(/^workos-user-[a-zA-Z0-9]{16}$/),
        },
      });
    });

    it('should allow overrides', () => {
      const refresh = createSuccessfulRefresh({
        sealedSession: 'custom-sealed',
        sessionId: 'custom-session',
      });

      expect(refresh.sealedSession).toBe('custom-sealed');
      expect(refresh.sessionId).toBe('custom-session');
    });
  });

  describe('createFailedRefresh', () => {
    it('should create a failed refresh result', () => {
      const refresh = createFailedRefresh();

      expect(refresh).toMatchObject({
        authenticated: false,
      });
      expect(refresh.sealedSession).toBeUndefined();
      expect(refresh.sessionId).toBeUndefined();
    });
  });

  describe('createSessionCookie', () => {
    it('should create a mock session cookie', () => {
      const cookie = createSessionCookie();

      expect(cookie).toMatch(/^wos-session-[a-zA-Z0-9]{64}$/);
    });
  });

  describe('createTestAuthUserId', () => {
    it('should create a valid UUID', () => {
      const userId = createTestAuthUserId();

      // UUID v4 format: xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx
      expect(userId).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
      );
    });
  });
});
