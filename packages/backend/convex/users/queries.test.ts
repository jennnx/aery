/**
 * Tests for user query functions
 *
 * These queries provide authentication state to the frontend and are
 * critical for the application's auth flow and user experience.
 */

import { describe, expect, it } from 'vitest';
import { api } from '../_generated/api';
import { getConvexTest } from '../test.setup';
import { createBusinessProfile, createUser } from '../test_fixtures';

describe('user queries', () => {
  describe('isOnboarded', () => {
    it('returns true for onboarded user', async () => {
      const t = getConvexTest();
      const asUser = t.withIdentity({
        subject: 'user-alice',
        email: 'alice@example.com',
      });

      await createUser(asUser, {
        workosUserId: 'user-alice',
        isOnboarded: true,
      });

      const result = await asUser.query(api.users.queries.isOnboarded, {});

      expect(result).toBe(true);
    });

    it('returns false for non-onboarded user', async () => {
      const t = getConvexTest();
      const asUser = t.withIdentity({
        subject: 'user-new',
        email: 'new@example.com',
      });

      await createUser(asUser, {
        workosUserId: 'user-new',
        isOnboarded: false,
      });

      const result = await asUser.query(api.users.queries.isOnboarded, {});

      expect(result).toBe(false);
    });

    it('throws when user is not authenticated', async () => {
      const t = getConvexTest();

      await expect(t.query(api.users.queries.isOnboarded, {})).rejects.toThrowError('Unauthorized');
    });

    it('throws when identity exists but user not in database', async () => {
      const t = getConvexTest();
      const asUser = t.withIdentity({
        subject: 'user-missing',
        email: 'missing@example.com',
      });

      await expect(asUser.query(api.users.queries.isOnboarded, {})).rejects.toThrowError(
        'Unauthorized'
      );
    });
  });

  describe('authState', () => {
    it('returns null for unauthenticated user', async () => {
      const t = getConvexTest();

      const result = await t.query(api.users.queries.authState, {});

      expect(result).toBeNull();
    });

    it('returns auth state for authenticated user without business profile', async () => {
      const t = getConvexTest();
      const asUser = t.withIdentity({
        subject: 'user-alice',
        email: 'alice@example.com',
      });

      const user = await createUser(asUser, {
        workosUserId: 'user-alice',
        isOnboarded: true,
        activeBusinessProfileId: null,
      });

      const result = await asUser.query(api.users.queries.authState, {});

      expect(result).toMatchObject({
        convexUserId: user?._id,
        activeBusinessProfileId: null,
        activeBusinessProfile: null,
        planTier: null,
        subscriptionStatus: null,
        isOnboarded: true,
      });
    });

    it('returns auth state with active business profile', async () => {
      const t = getConvexTest();
      const asUser = t.withIdentity({
        subject: 'user-bob',
        email: 'bob@example.com',
      });

      // Create business profile
      const profile = await createBusinessProfile(asUser, {
        userId: 'user-bob',
        name: 'Bob Corp',
      });
      if (!profile) throw new Error('Failed to create profile');

      // Create user with active business profile
      const user = await createUser(asUser, {
        workosUserId: 'user-bob',
        isOnboarded: true,
        activeBusinessProfileId: profile._id,
      });

      const result = await asUser.query(api.users.queries.authState, {});

      expect(result).toMatchObject({
        convexUserId: user?._id,
        activeBusinessProfileId: profile._id,
        planTier: null,
        subscriptionStatus: null,
        isOnboarded: true,
      });

      // Verify activeBusinessProfile is included
      expect(result?.activeBusinessProfile).toMatchObject({
        _id: profile._id,
        userId: 'user-bob',
        name: 'Bob Corp',
        isDeleted: false,
      });
    });

    it('filters out deleted business profile', async () => {
      const t = getConvexTest();
      const asUser = t.withIdentity({
        subject: 'user-charlie',
        email: 'charlie@example.com',
      });

      // Create deleted business profile
      const profile = await createBusinessProfile(asUser, {
        userId: 'user-charlie',
        name: 'Deleted Corp',
        isDeleted: true,
      });
      if (!profile) throw new Error('Failed to create profile');

      // Create user with deleted profile as active
      await createUser(asUser, {
        workosUserId: 'user-charlie',
        isOnboarded: true,
        activeBusinessProfileId: profile._id,
      });

      const result = await asUser.query(api.users.queries.authState, {});

      // Deleted profile should be filtered out
      expect(result?.activeBusinessProfileId).toBeNull();
      expect(result?.activeBusinessProfile).toBeNull();
    });

    it('returns plan tier when set', async () => {
      const t = getConvexTest();
      const asUser = t.withIdentity({
        subject: 'user-pro',
        email: 'pro@example.com',
      });

      await createUser(asUser, {
        workosUserId: 'user-pro',
        isOnboarded: true,
      });

      // Manually set plan tier on user
      const _userDoc = await asUser.run(async ctx => {
        const user = await ctx.db
          .query('users')
          .withIndex('by_workos_user_id', q => q.eq('workosUserId', 'user-pro'))
          .first();
        if (!user) throw new Error('User not found');
        await ctx.db.patch(user._id, { planTier: 'pro' });
        return user;
      });

      const result = await asUser.query(api.users.queries.authState, {});

      expect(result?.planTier).toBe('pro');
    });

    it('returns subscription status when set', async () => {
      const t = getConvexTest();
      const asUser = t.withIdentity({
        subject: 'user-active',
        email: 'active@example.com',
      });

      await createUser(asUser, {
        workosUserId: 'user-active',
        isOnboarded: true,
      });

      // Manually set subscription status on user
      await asUser.run(async ctx => {
        const user = await ctx.db
          .query('users')
          .withIndex('by_workos_user_id', q => q.eq('workosUserId', 'user-active'))
          .first();
        if (!user) throw new Error('User not found');
        await ctx.db.patch(user._id, { subscriptionStatus: 'active' });
      });

      const result = await asUser.query(api.users.queries.authState, {});

      expect(result?.subscriptionStatus).toBe('active');
    });

    it('returns null for identity without database record', async () => {
      const t = getConvexTest();
      const asUser = t.withIdentity({
        subject: 'user-missing',
        email: 'missing@example.com',
      });

      // Don't create user in database
      const result = await asUser.query(api.users.queries.authState, {});

      expect(result).toBeNull();
    });
  });

  describe('me', () => {
    it('returns user object for authenticated user', async () => {
      const t = getConvexTest();
      const asUser = t.withIdentity({
        subject: 'user-alice',
        email: 'alice@example.com',
        first_name: 'Alice',
        last_name: 'Smith',
      });

      await createUser(asUser, {
        workosUserId: 'user-alice',
        isOnboarded: true,
      });

      const result = await asUser.query(api.users.queries.me, {});

      expect(result).toMatchObject({
        workosUserId: 'user-alice',
        email: 'alice@example.com',
        first_name: 'Alice',
        last_name: 'Smith',
        subject: 'user-alice',
        isOnboarded: true,
      });

      // Verify convexUserId is present
      expect(result.convexUserId).toBeDefined();
    });

    it('throws when user is not authenticated', async () => {
      const t = getConvexTest();

      await expect(t.query(api.users.queries.me, {})).rejects.toThrowError('Unauthorized');
    });

    it('throws when identity exists but user not in database', async () => {
      const t = getConvexTest();
      const asUser = t.withIdentity({
        subject: 'user-missing',
        email: 'missing@example.com',
      });

      await expect(asUser.query(api.users.queries.me, {})).rejects.toThrowError('Unauthorized');
    });

    it('returns user with all database fields', async () => {
      const t = getConvexTest();
      const asUser = t.withIdentity({
        subject: 'user-full',
        email: 'full@example.com',
      });

      // Create business profile
      const profile = await createBusinessProfile(asUser, {
        userId: 'user-full',
        name: 'Full Corp',
      });

      const user = await createUser(asUser, {
        workosUserId: 'user-full',
        isOnboarded: true,
        activeBusinessProfileId: profile?._id ?? null,
      });

      const result = await asUser.query(api.users.queries.me, {});

      // Verify all expected fields are present
      expect(result._id).toBe(user?._id);
      expect(result.workosUserId).toBe('user-full');
      expect(result.isOnboarded).toBe(true);
      expect(result.activeBusinessProfileId).toBe(profile?._id);
      expect(result._creationTime).toBeDefined();
    });
  });

  describe('edge cases and integration', () => {
    it('authState handles user with all subscription fields', async () => {
      const t = getConvexTest();
      const asUser = t.withIdentity({
        subject: 'user-complete',
        email: 'complete@example.com',
      });

      await createUser(asUser, {
        workosUserId: 'user-complete',
        isOnboarded: true,
      });

      // Set all subscription-related fields
      await asUser.run(async ctx => {
        const user = await ctx.db
          .query('users')
          .withIndex('by_workos_user_id', q => q.eq('workosUserId', 'user-complete'))
          .first();
        if (!user) throw new Error('User not found');
        await ctx.db.patch(user._id, {
          planTier: 'scale',
          subscriptionStatus: 'trialing',
        });
      });

      const result = await asUser.query(api.users.queries.authState, {});

      expect(result).toMatchObject({
        planTier: 'scale',
        subscriptionStatus: 'trialing',
        isOnboarded: true,
      });
    });

    it('multiple users get their own auth state', async () => {
      const t = getConvexTest();

      // Create Alice with launch plan
      const asAlice = t.withIdentity({
        subject: 'user-alice-multi',
        email: 'alice@multi.com',
      });
      await createUser(asAlice, { workosUserId: 'user-alice-multi', isOnboarded: true });
      await asAlice.run(async ctx => {
        const user = await ctx.db
          .query('users')
          .withIndex('by_workos_user_id', q => q.eq('workosUserId', 'user-alice-multi'))
          .first();
        if (user) await ctx.db.patch(user._id, { planTier: 'launch' });
      });

      // Create Bob with pro plan
      const asBob = t.withIdentity({
        subject: 'user-bob-multi',
        email: 'bob@multi.com',
      });
      await createUser(asBob, { workosUserId: 'user-bob-multi', isOnboarded: false });
      await asBob.run(async ctx => {
        const user = await ctx.db
          .query('users')
          .withIndex('by_workos_user_id', q => q.eq('workosUserId', 'user-bob-multi'))
          .first();
        if (user) await ctx.db.patch(user._id, { planTier: 'pro' });
      });

      // Verify Alice gets her own state
      const aliceState = await asAlice.query(api.users.queries.authState, {});
      expect(aliceState?.planTier).toBe('launch');
      expect(aliceState?.isOnboarded).toBe(true);

      // Verify Bob gets his own state
      const bobState = await asBob.query(api.users.queries.authState, {});
      expect(bobState?.planTier).toBe('pro');
      expect(bobState?.isOnboarded).toBe(false);

      // Verify they're different users
      expect(aliceState?.convexUserId).not.toBe(bobState?.convexUserId);
    });

    it('isOnboarded reflects current database state', async () => {
      const t = getConvexTest();
      const asUser = t.withIdentity({
        subject: 'user-dynamic',
        email: 'dynamic@example.com',
      });

      await createUser(asUser, {
        workosUserId: 'user-dynamic',
        isOnboarded: false,
      });

      // Initially not onboarded
      let result = await asUser.query(api.users.queries.isOnboarded, {});
      expect(result).toBe(false);

      // Update to onboarded
      await asUser.run(async ctx => {
        const user = await ctx.db
          .query('users')
          .withIndex('by_workos_user_id', q => q.eq('workosUserId', 'user-dynamic'))
          .first();
        if (user) await ctx.db.patch(user._id, { isOnboarded: true });
      });

      // Now should be onboarded
      result = await asUser.query(api.users.queries.isOnboarded, {});
      expect(result).toBe(true);
    });
  });
});
