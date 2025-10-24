/**
 * Tests for billing usage utility functions
 *
 * These utilities handle billing period resolution and PST week calculation
 * for the usage event ledger system.
 */

import { describe, expect, it } from 'vitest';
import { getConvexTest } from '../../test.setup';
import { createUser } from '../../test_fixtures';
import { getCurrentPeriod, getPstWeekRange } from './utils';

describe('billing usage utilities', () => {
  describe('getCurrentPeriod', () => {
    it('returns correct period when user has valid billing period fields', async () => {
      const t = getConvexTest();
      const asUser = t.withIdentity({
        subject: 'user-alice',
        email: 'alice@example.com',
      });

      // Create user with billing period
      const user = await createUser(asUser, {
        workosUserId: 'user-alice',
        isOnboarded: true,
      });
      if (!user) throw new Error('Failed to create user');

      // Set billing period
      const periodStart = Date.now() - 10 * 24 * 60 * 60 * 1000; // 10 days ago
      const periodEnd = Date.now() + 20 * 24 * 60 * 60 * 1000; // 20 days from now
      await asUser.run(async ctx => {
        await ctx.db.patch(user._id, {
          currentPeriodStart: periodStart,
          currentPeriodEnd: periodEnd,
        });
      });

      // Test getCurrentPeriod
      const result = await asUser.run(async ctx => {
        return getCurrentPeriod(ctx, user.workosUserId);
      });

      expect(result).toEqual({
        start: periodStart,
        end: periodEnd,
      });
    });

    it('throws when user does not exist', async () => {
      const t = getConvexTest();
      const fakeId = await t.run(async ctx => {
        // Create a temporary user and get its ID, then delete it
        const tempId = await ctx.db.insert('users', {
          workosUserId: 'temp',
          isOnboarded: false,
          activeBusinessProfileId: null,
        });
        await ctx.db.delete(tempId);
        return tempId;
      });

      await expect(
        t.run(async ctx => {
          return getCurrentPeriod(ctx, fakeId);
        })
      ).rejects.toThrowError('User not found');
    });

    it('throws when user has missing currentPeriodStart', async () => {
      const t = getConvexTest();
      const asUser = t.withIdentity({
        subject: 'user-bob',
        email: 'bob@example.com',
      });

      const user = await createUser(asUser, {
        workosUserId: 'user-bob',
      });
      if (!user) throw new Error('Failed to create user');

      // Ensure currentPeriodStart is not set
      await asUser.run(async ctx => {
        await ctx.db.patch(user._id, {
          currentPeriodStart: undefined,
        });
      });

      await expect(
        asUser.run(async ctx => {
          return getCurrentPeriod(ctx, user.workosUserId);
        })
      ).rejects.toThrowError('User billing period not configured');
    });

    it('throws when user has missing currentPeriodEnd', async () => {
      const t = getConvexTest();
      const asUser = t.withIdentity({
        subject: 'user-charlie',
        email: 'charlie@example.com',
      });

      const user = await createUser(asUser, {
        workosUserId: 'user-charlie',
      });
      if (!user) throw new Error('Failed to create user');

      // Set only currentPeriodStart
      await asUser.run(async ctx => {
        await ctx.db.patch(user._id, {
          currentPeriodEnd: undefined,
        });
      });

      await expect(
        asUser.run(async ctx => {
          return getCurrentPeriod(ctx, user.workosUserId);
        })
      ).rejects.toThrowError('User billing period not configured');
    });

    it('throws when both billing period fields are missing', async () => {
      const t = getConvexTest();
      const asUser = t.withIdentity({
        subject: 'user-dave',
        email: 'dave@example.com',
      });

      const user = await createUser(asUser, {
        workosUserId: 'user-dave',
      });
      if (!user) throw new Error('Failed to create user');

      await asUser.run(async ctx => {
        await ctx.db.patch(user._id, {
          currentPeriodStart: undefined,
          currentPeriodEnd: undefined,
        });
      });

      // User has no billing period fields set
      await expect(
        asUser.run(async ctx => {
          return getCurrentPeriod(ctx, user.workosUserId);
        })
      ).rejects.toThrowError('User billing period not configured');
    });
  });

  describe('getPstWeekRange', () => {
    it('returns correct week boundaries for a time in the middle of a week', () => {
      // Wednesday, January 10, 2024 at 3:00 PM PST
      const wed = new Date('2024-01-10T15:00:00-08:00').getTime();
      const result = getPstWeekRange(wed);

      // Week should start Monday, January 8, 2024 at 00:00 PST
      const expectedStart = new Date('2024-01-08T00:00:00-08:00').getTime();
      // Week should end Monday, January 15, 2024 at 00:00 PST
      const expectedEnd = new Date('2024-01-15T00:00:00-08:00').getTime();

      expect(result.weekStart).toBe(expectedStart);
      expect(result.weekEnd).toBe(expectedEnd);
    });

    it('returns correct week boundaries when time is exactly at week start', () => {
      // Monday, January 8, 2024 at 00:00:00 PST (exactly at week boundary)
      const mon = new Date('2024-01-08T00:00:00-08:00').getTime();
      const result = getPstWeekRange(mon);

      // Should return same Monday as start
      const expectedStart = mon;
      const expectedEnd = new Date('2024-01-15T00:00:00-08:00').getTime();

      expect(result.weekStart).toBe(expectedStart);
      expect(result.weekEnd).toBe(expectedEnd);
    });

    it('returns correct week boundaries when time is just before week end', () => {
      // Sunday, January 14, 2024 at 11:59 PM PST (last moment of week)
      const sun = new Date('2024-01-14T23:59:59-08:00').getTime();
      const result = getPstWeekRange(sun);

      // Week should still start Monday, January 8
      const expectedStart = new Date('2024-01-08T00:00:00-08:00').getTime();
      const expectedEnd = new Date('2024-01-15T00:00:00-08:00').getTime();

      expect(result.weekStart).toBe(expectedStart);
      expect(result.weekEnd).toBe(expectedEnd);
    });

    it('handles DST transition - spring forward (PST -> PDT)', () => {
      // Sunday, March 10, 2024 at 3:00 AM PDT (after DST transition)
      // DST transition happens at 2:00 AM PST -> 3:00 AM PDT
      const afterDst = new Date('2024-03-10T15:00:00-07:00').getTime();
      const result = getPstWeekRange(afterDst);

      // Week should start Monday, March 4, 2024 at 00:00 PST
      const expectedStart = new Date('2024-03-04T00:00:00-08:00').getTime();
      // Week should end Monday, March 11, 2024 at 00:00 PDT
      const expectedEnd = new Date('2024-03-11T00:00:00-07:00').getTime();

      expect(result.weekStart).toBe(expectedStart);
      expect(result.weekEnd).toBe(expectedEnd);
    });

    it('handles DST transition - fall back (PDT -> PST)', () => {
      // Sunday, November 3, 2024 at 1:30 AM PST (after falling back)
      // DST transition happens at 2:00 AM PDT -> 1:00 AM PST
      const afterDst = new Date('2024-11-03T13:00:00-08:00').getTime();
      const result = getPstWeekRange(afterDst);

      // Week should start Monday, October 28, 2024 at 00:00 PDT
      const expectedStart = new Date('2024-10-28T00:00:00-07:00').getTime();
      // Week should end Monday, November 4, 2024 at 00:00 PST
      const expectedEnd = new Date('2024-11-04T00:00:00-08:00').getTime();

      expect(result.weekStart).toBe(expectedStart);
      expect(result.weekEnd).toBe(expectedEnd);
    });

    it('handles edge case of year boundary', () => {
      // Wednesday, January 1, 2025 (New Year's Day)
      const newYear = new Date('2025-01-01T12:00:00-08:00').getTime();
      const result = getPstWeekRange(newYear);

      // Week should start Monday, December 30, 2024
      const expectedStart = new Date('2024-12-30T00:00:00-08:00').getTime();
      // Week should end Monday, January 6, 2025
      const expectedEnd = new Date('2025-01-06T00:00:00-08:00').getTime();

      expect(result.weekStart).toBe(expectedStart);
      expect(result.weekEnd).toBe(expectedEnd);
    });

    it('returns consistent results for times within the same week', () => {
      // Multiple times within the week of January 8-14, 2024
      const monday = new Date('2024-01-08T09:00:00-08:00').getTime();
      const tuesday = new Date('2024-01-09T14:00:00-08:00').getTime();
      const friday = new Date('2024-01-12T18:00:00-08:00').getTime();
      const sunday = new Date('2024-01-14T21:00:00-08:00').getTime();

      const resultMon = getPstWeekRange(monday);
      const resultTue = getPstWeekRange(tuesday);
      const resultFri = getPstWeekRange(friday);
      const resultSun = getPstWeekRange(sunday);

      // All should have the same week boundaries
      expect(resultMon).toEqual(resultTue);
      expect(resultTue).toEqual(resultFri);
      expect(resultFri).toEqual(resultSun);
    });

    it('returns 7 days difference between weekStart and weekEnd', () => {
      const now = Date.now();
      const result = getPstWeekRange(now);

      const diffMs = result.weekEnd - result.weekStart;
      const diffDays = diffMs / (24 * 60 * 60 * 1000);

      expect(diffDays).toBe(7);
    });
  });
});
