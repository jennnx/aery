import { faker } from '@faker-js/faker';
import { Factory } from 'fishery';

/**
 * Mock WorkOS authentication result object
 */
export interface MockAuthenticationResult {
  authenticated: boolean;
  sessionId?: string;
  user?: {
    id: string;
  };
  reason?: string;
}

/**
 * Mock WorkOS refresh result object
 */
export interface MockRefreshResult extends MockAuthenticationResult {
  sealedSession?: string;
}

/**
 * Authentication result factory
 */
const authResultFactory = Factory.define<MockAuthenticationResult>(
  ({ transientParams }) => {
    const isAuthenticated = transientParams.authenticated ?? true;

    if (isAuthenticated) {
      return {
        authenticated: true,
        sessionId: `session-${faker.string.alphanumeric(10)}`,
        user: {
          id: `workos-user-${faker.string.alphanumeric(16)}`,
        },
      };
    }
    return {
      authenticated: false,
      reason: transientParams.reason ?? 'session_expired',
    };
  }
);

/**
 * Refresh result factory
 */
const refreshResultFactory = Factory.define<MockRefreshResult>(
  ({ transientParams }) => {
    const isAuthenticated = transientParams.authenticated ?? true;

    if (isAuthenticated) {
      return {
        authenticated: true,
        sealedSession: `sealed-${faker.string.alphanumeric(32)}`,
        sessionId: `session-${faker.string.alphanumeric(10)}`,
        user: {
          id: `workos-user-${faker.string.alphanumeric(16)}`,
        },
      };
    }
    return {
      authenticated: false,
    };
  }
);

/**
 * Create a successful authentication result
 */
export function createSuccessfulAuth(
  overrides: Partial<MockAuthenticationResult> = {}
): MockAuthenticationResult {
  return authResultFactory.transient({ authenticated: true }).build(overrides);
}

/**
 * Create a failed authentication result
 */
export function createFailedAuth(
  reason = 'session_expired',
  overrides: Partial<MockAuthenticationResult> = {}
): MockAuthenticationResult {
  return authResultFactory
    .transient({ authenticated: false, reason })
    .build(overrides);
}

/**
 * Create a successful refresh result
 */
export function createSuccessfulRefresh(
  overrides: Partial<MockRefreshResult> = {}
): MockRefreshResult {
  return refreshResultFactory
    .transient({ authenticated: true })
    .build(overrides);
}

/**
 * Create a failed refresh result
 */
export function createFailedRefresh(
  overrides: Partial<MockRefreshResult> = {}
): MockRefreshResult {
  return refreshResultFactory
    .transient({ authenticated: false })
    .build(overrides);
}

/**
 * Create a mock session cookie value
 */
export function createSessionCookie(): string {
  return `wos-session-${faker.string.alphanumeric(64)}`;
}

/**
 * Create a mock test auth user ID for E2E mode
 */
export function createTestAuthUserId(): string {
  return faker.string.uuid();
}
