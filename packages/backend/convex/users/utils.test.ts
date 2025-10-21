/**
 * Tests for user authentication utility functions
 *
 * These functions are security-critical - they verify user authentication
 * and provide typed user objects throughout the application.
 */

import { describe, expect, it } from 'vitest';
import { getConvexTest } from '../test.setup';
import { createUser } from '../test_fixtures';
import { auth, requireAuth } from './utils';

describe('user authentication utilities', () => {
  describe('auth', () => {
    it('returns user when authenticated with valid WorkOS identity', async () => {
      const t = getConvexTest();
      const asUser = t.withIdentity({
        subject: 'user-alice',
        email: 'alice@example.com',
        first_name: 'Alice',
        last_name: 'Smith',
        profile_picture_url: 'https://example.com/alice.jpg',
      });

      // Create the user in the database
      await createUser(asUser, { workosUserId: 'user-alice' });

      const result = await asUser.run(async ctx => {
        return await auth(ctx);
      });

      expect(result).toMatchObject({
        workosUserId: 'user-alice',
        email: 'alice@example.com',
        first_name: 'Alice',
        last_name: 'Smith',
        profile_picture_url: 'https://example.com/alice.jpg',
        subject: 'user-alice',
        isOnboarded: true,
      });

      // Verify convexUserId is set
      expect(result?.convexUserId).toBeDefined();
    });

    it('returns user with minimal identity fields', async () => {
      const t = getConvexTest();
      const asUser = t.withIdentity({
        subject: 'user-bob',
        email: 'bob@example.com',
        // Optional fields omitted
      });

      await createUser(asUser, { workosUserId: 'user-bob' });

      const result = await asUser.run(async ctx => {
        return await auth(ctx);
      });

      expect(result).toMatchObject({
        workosUserId: 'user-bob',
        email: 'bob@example.com',
      });
    });

    it('returns null when user is not authenticated', async () => {
      const t = getConvexTest();

      // No identity provided - anonymous user
      const result = await t.run(async ctx => {
        return await auth(ctx);
      });

      expect(result).toBeNull();
    });

    it('returns null when identity exists but user not in database', async () => {
      const t = getConvexTest();
      const asUser = t.withIdentity({
        subject: 'user-charlie',
        email: 'charlie@example.com',
      });

      // Don't create user in database - simulate WorkOS user without Convex record
      const result = await asUser.run(async ctx => {
        return await auth(ctx);
      });

      expect(result).toBeNull();
    });

    it('handles provided identity parameter', async () => {
      const t = getConvexTest();

      // Create user
      await createUser(t, { workosUserId: 'user-dave' });

      // Test with manually provided identity
      const result = await t.run(async ctx => {
        const mockIdentity = {
          subject: 'user-dave',
          email: 'dave@example.com',
          first_name: 'Dave',
          tokenIdentifier: 'mock-token',
          issuer: 'https://api.workos.com/',
        };
        return await auth(ctx, mockIdentity);
      });

      expect(result).toMatchObject({
        workosUserId: 'user-dave',
        email: 'dave@example.com',
        first_name: 'Dave',
      });
    });
  });

  describe('requireAuth', () => {
    it('returns user when authenticated', async () => {
      const t = getConvexTest();
      const asUser = t.withIdentity({
        subject: 'user-alice',
        email: 'alice@example.com',
        first_name: 'Alice',
        last_name: 'Smith',
      });

      await createUser(asUser, { workosUserId: 'user-alice' });

      const result = await asUser.run(async ctx => {
        return await requireAuth(ctx);
      });

      expect(result).toMatchObject({
        workosUserId: 'user-alice',
        email: 'alice@example.com',
        first_name: 'Alice',
        last_name: 'Smith',
      });

      expect(result.convexUserId).toBeDefined();
    });

    it('throws when user is not authenticated', async () => {
      const t = getConvexTest();

      await expect(
        t.run(async ctx => {
          return await requireAuth(ctx);
        })
      ).rejects.toThrowError('Unauthorized');
    });

    it('throws when identity exists but user not in database', async () => {
      const t = getConvexTest();
      const asUser = t.withIdentity({
        subject: 'user-eve',
        email: 'eve@example.com',
      });

      // Don't create user in database
      await expect(
        asUser.run(async ctx => {
          return await requireAuth(ctx);
        })
      ).rejects.toThrowError('Unauthorized');
    });
  });

  describe('user object structure', () => {
    it('returns user with all expected fields', async () => {
      const t = getConvexTest();
      const asUser = t.withIdentity({
        subject: 'user-full',
        email: 'full@example.com',
        first_name: 'Full',
        last_name: 'User',
        profile_picture_url: 'https://example.com/full.jpg',
      });

      const createdUser = await createUser(asUser, {
        workosUserId: 'user-full',
        isOnboarded: true,
      });

      const result = await asUser.run(async ctx => {
        return await auth(ctx);
      });

      if (!result) throw new Error('Expected user to be returned');

      // Verify all WorkOS identity fields
      expect(result.email).toBe('full@example.com');
      expect(result.first_name).toBe('Full');
      expect(result.last_name).toBe('User');
      expect(result.profile_picture_url).toBe('https://example.com/full.jpg');
      expect(result.subject).toBe('user-full');

      // Verify Convex user fields
      expect(result.workosUserId).toBe('user-full');
      expect(result.convexUserId).toBe(createdUser?._id);
      expect(result.isOnboarded).toBe(true);
      expect(result._id).toBe(createdUser?._id);
      expect(result._creationTime).toBeDefined();
    });

    it('preserves activeBusinessProfileId from database', async () => {
      const t = getConvexTest();
      const asUser = t.withIdentity({
        subject: 'user-profile',
        email: 'profile@example.com',
      });

      // Create business profile first
      const businessProfileId = await asUser.run(async ctx => {
        return await ctx.db.insert('businessProfiles', {
          userId: 'user-profile',
          name: 'Test Business',
          summary: 'Test summary',
          isDeleted: false,
        });
      });

      // Create user with activeBusinessProfileId
      await createUser(asUser, {
        workosUserId: 'user-profile',
        activeBusinessProfileId: businessProfileId,
      });

      const result = await asUser.run(async ctx => {
        return await auth(ctx);
      });

      expect(result?.activeBusinessProfileId).toBe(businessProfileId);
    });
  });

  describe('edge cases', () => {
    it('handles user without optional WorkOS fields', async () => {
      const t = getConvexTest();
      const asUser = t.withIdentity({
        subject: 'user-minimal',
        email: 'minimal@example.com',
        // No first_name, last_name, or profile_picture_url
      });

      await createUser(asUser, { workosUserId: 'user-minimal' });

      const result = await asUser.run(async ctx => {
        return await auth(ctx);
      });

      expect(result).toMatchObject({
        workosUserId: 'user-minimal',
        email: 'minimal@example.com',
      });
    });

    it('handles newly created user who is not onboarded', async () => {
      const t = getConvexTest();
      const asUser = t.withIdentity({
        subject: 'user-new',
        email: 'new@example.com',
      });

      await createUser(asUser, {
        workosUserId: 'user-new',
        isOnboarded: false,
      });

      const result = await asUser.run(async ctx => {
        return await auth(ctx);
      });

      expect(result?.isOnboarded).toBe(false);
    });

    it('requireAuth validates convexUserId is present', async () => {
      const t = getConvexTest();
      const asUser = t.withIdentity({
        subject: 'user-test',
        email: 'test@example.com',
      });

      await createUser(asUser, { workosUserId: 'user-test' });

      const result = await asUser.run(async ctx => {
        return await requireAuth(ctx);
      });

      // The check in requireAuth is: if (!user?.convexUserId)
      // This ensures convexUserId is truthy (not null/undefined)
      expect(result.convexUserId).toBeDefined();
      expect(result.convexUserId).not.toBeNull();
    });
  });

  describe('authentication flow integration', () => {
    it('supports multiple users with different identities', async () => {
      const t = getConvexTest();

      // Create two different users
      const asAlice = t.withIdentity({
        subject: 'user-alice-multi',
        email: 'alice-multi@example.com',
      });
      const asBob = t.withIdentity({
        subject: 'user-bob-multi',
        email: 'bob-multi@example.com',
      });

      await createUser(asAlice, { workosUserId: 'user-alice-multi' });
      await createUser(asBob, { workosUserId: 'user-bob-multi' });

      // Verify Alice gets Alice's user
      const aliceResult = await asAlice.run(async ctx => {
        return await auth(ctx);
      });
      expect(aliceResult?.email).toBe('alice-multi@example.com');
      expect(aliceResult?.workosUserId).toBe('user-alice-multi');

      // Verify Bob gets Bob's user
      const bobResult = await asBob.run(async ctx => {
        return await auth(ctx);
      });
      expect(bobResult?.email).toBe('bob-multi@example.com');
      expect(bobResult?.workosUserId).toBe('user-bob-multi');

      // Verify they are different users
      expect(aliceResult?.convexUserId).not.toBe(bobResult?.convexUserId);
    });
  });
});
