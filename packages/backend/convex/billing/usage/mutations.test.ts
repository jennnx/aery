/**
 * Tests for billing usage consume() mutation
 *
 * Tests are organized by complexity:
 * 1. Nominal costs (simplest - base cost application)
 * 2. Idempotency (duplicate detection)
 * 3. forceFree override (explicit free events)
 * 4. Validation (required fields)
 * 5. Watermark freebies (complex - 100 lifetime per quiz)
 * 6. Weekly preview freebies (complex - 30 per PST week)
 */

import { describe, expect, it } from 'vitest';
import { internal } from '../../_generated/api';
import { getConvexTest } from '../../test.setup';
import { createBusinessProfile, createQuiz, createRelease, createUser } from '../../test_fixtures';
import { NOMINAL_COSTS } from './config';

describe('billing usage consume() mutation', () => {
  describe('nominal costs - base cost application', () => {
    it('applies QUIZ_CREATE nominal cost (15 AI credits)', async () => {
      const t = getConvexTest();
      const asUser = t.withIdentity({ subject: 'user-1', email: 'user1@test.com' });

      const user = await createUser(asUser, { workosUserId: 'user-1' });
      if (!user) throw new Error('Failed to create user');

      const profile = await createBusinessProfile(asUser, { userId: 'user-1' });
      if (!profile) throw new Error('Failed to create profile');

      const result = await asUser.run(ctx =>
        ctx.runMutation(internal.billing.usage.mutations.consume, {
          event: {
            eventType: 'QUIZ_CREATE',
            userId: 'user-1',
            businessProfileId: profile._id,
            idempotencyKey: 'quiz-create-1',
          },
        })
      );

      expect(result).toMatchObject({
        eventType: 'QUIZ_CREATE',
        aiCredits: NOMINAL_COSTS.QUIZ_CREATE.aiCredits,
        leads: NOMINAL_COSTS.QUIZ_CREATE.leads,
        isFree: false,
      });

      // Verify event stored in database
      const events = await asUser.run(async ctx => {
        return ctx.db
          .query('usageEvents')
          .withIndex('by_user', q => q.eq('userId', 'user-1'))
          .collect();
      });

      expect(events).toHaveLength(1);
      expect(events[0]).toMatchObject({
        userId: 'user-1',
        eventType: 'QUIZ_CREATE',
        aiCredits: 15,
        leads: 0,
        isFree: false,
      });
    });

    it('applies PROFILE_CREATE nominal cost (15 AI credits)', async () => {
      const t = getConvexTest();
      const asUser = t.withIdentity({ subject: 'user-2', email: 'user2@test.com' });

      const user = await createUser(asUser, { workosUserId: 'user-2' });
      if (!user) throw new Error('Failed to create user');

      const result = await asUser.run(ctx =>
        ctx.runMutation(internal.billing.usage.mutations.consume, {
          event: {
            eventType: 'PROFILE_CREATE',
            userId: 'user-2',
            idempotencyKey: 'profile-create-1',
          },
        })
      );

      expect(result).toMatchObject({
        eventType: 'PROFILE_CREATE',
        aiCredits: NOMINAL_COSTS.PROFILE_CREATE.aiCredits,
        leads: NOMINAL_COSTS.PROFILE_CREATE.leads,
        isFree: false,
      });
    });

    it('applies MAGIC_EDIT_PAGE nominal cost (1 AI credit)', async () => {
      const t = getConvexTest();
      const asUser = t.withIdentity({ subject: 'user-3', email: 'user3@test.com' });

      const user = await createUser(asUser, { workosUserId: 'user-3' });
      if (!user) throw new Error('Failed to create user');

      const quiz = await createQuiz(asUser, { userId: 'user-3' });
      if (!quiz) throw new Error('Failed to create quiz');

      const result = await asUser.run(ctx =>
        ctx.runMutation(internal.billing.usage.mutations.consume, {
          event: {
            eventType: 'MAGIC_EDIT_PAGE',
            userId: 'user-3',
            businessProfileId: quiz.businessProfileId,
            quizId: quiz._id,
            idempotencyKey: 'magic-edit-page-1',
          },
        })
      );

      expect(result).toMatchObject({
        eventType: 'MAGIC_EDIT_PAGE',
        aiCredits: NOMINAL_COSTS.MAGIC_EDIT_PAGE.aiCredits,
        leads: NOMINAL_COSTS.MAGIC_EDIT_PAGE.leads,
        isFree: false,
      });
    });

    it('applies MAGIC_EDIT_INLINE nominal cost (0 AI credits - free by design)', async () => {
      const t = getConvexTest();
      const asUser = t.withIdentity({ subject: 'user-4', email: 'user4@test.com' });

      const user = await createUser(asUser, { workosUserId: 'user-4' });
      if (!user) throw new Error('Failed to create user');

      const quiz = await createQuiz(asUser, { userId: 'user-4' });
      if (!quiz) throw new Error('Failed to create quiz');

      const result = await asUser.run(ctx =>
        ctx.runMutation(internal.billing.usage.mutations.consume, {
          event: {
            eventType: 'MAGIC_EDIT_INLINE',
            userId: 'user-4',
            businessProfileId: quiz.businessProfileId,
            quizId: quiz._id,
            idempotencyKey: 'magic-edit-inline-1',
          },
        })
      );

      expect(result).toMatchObject({
        eventType: 'MAGIC_EDIT_INLINE',
        aiCredits: 0,
        leads: 0,
        isFree: false, // Not a "freebie" - just nominal zero cost
      });
    });

    it('applies EDITOR_CHAT_TOOL nominal cost (3 AI credits)', async () => {
      const t = getConvexTest();
      const asUser = t.withIdentity({ subject: 'user-5', email: 'user5@test.com' });

      const user = await createUser(asUser, { workosUserId: 'user-5' });
      if (!user) throw new Error('Failed to create user');

      const quiz = await createQuiz(asUser, { userId: 'user-5' });
      if (!quiz) throw new Error('Failed to create quiz');

      const result = await asUser.run(ctx =>
        ctx.runMutation(internal.billing.usage.mutations.consume, {
          event: {
            eventType: 'EDITOR_CHAT_TOOL',
            userId: user.workosUserId,
            businessProfileId: quiz.businessProfileId,
            quizId: quiz._id,
            idempotencyKey: 'editor-chat-tool-1',
          },
        })
      );

      expect(result).toMatchObject({
        eventType: 'EDITOR_CHAT_TOOL',
        aiCredits: NOMINAL_COSTS.EDITOR_CHAT_TOOL.aiCredits,
        leads: NOMINAL_COSTS.EDITOR_CHAT_TOOL.leads,
        isFree: false,
      });
    });

    it('applies LEAD_CAPTURED nominal cost (1 lead) when watermark is OFF', async () => {
      const t = getConvexTest();
      const asUser = t.withIdentity({ subject: 'user-6', email: 'user6@test.com' });

      const user = await createUser(asUser, { workosUserId: 'user-6' });
      if (!user) throw new Error('Failed to create user');

      const quiz = await createQuiz(asUser, { userId: 'user-6' });
      if (!quiz) throw new Error('Failed to create quiz');

      // Create release with watermark OFF (displayAeryLogo = false)
      const release = await createRelease(asUser, {
        quizId: quiz._id,
        displayAeryLogo: false,
      });
      if (!release) throw new Error('Failed to create release');

      const result = await asUser.run(ctx =>
        ctx.runMutation(internal.billing.usage.mutations.consume, {
          event: {
            eventType: 'LEAD_CAPTURED',
            userId: user.workosUserId,
            businessProfileId: quiz.businessProfileId,
            quizId: quiz._id,
            idempotencyKey: 'lead-captured-1',
          },
        })
      );

      expect(result).toMatchObject({
        eventType: 'LEAD_CAPTURED',
        aiCredits: 0,
        leads: 1,
        isFree: false,
      });
    });

    it('applies PREVIEW_RESULT nominal cost (3 AI credits) after weekly freebies exhausted', async () => {
      const t = getConvexTest();
      const asUser = t.withIdentity({ subject: 'user-7', email: 'user7@test.com' });

      const user = await createUser(asUser, { workosUserId: 'user-7' });
      if (!user) throw new Error('Failed to create user');

      const quiz = await createQuiz(asUser, { userId: 'user-7' });
      if (!quiz) throw new Error('Failed to create quiz');

      // Simulate 30 prior free preview events in the current week
      await asUser.run(async ctx => {
        for (let i = 0; i < 30; i++) {
          await ctx.db.insert('usageEvents', {
            userId: user.workosUserId,
            businessProfileId: quiz.businessProfileId,
            quizId: quiz._id,
            eventType: 'PREVIEW_RESULT',
            aiCredits: 0,
            leads: 0,
            isFree: true,
            idempotencyKey: `prev-free-${i}`,
          });
        }
      });

      const result = await asUser.run(ctx =>
        ctx.runMutation(internal.billing.usage.mutations.consume, {
          event: {
            eventType: 'PREVIEW_RESULT',
            userId: user.workosUserId,
            businessProfileId: quiz.businessProfileId,
            quizId: quiz._id,
            idempotencyKey: 'preview-result-1',
          },
        })
      );

      expect(result).toMatchObject({
        eventType: 'PREVIEW_RESULT',
        aiCredits: 3,
        leads: 0,
        isFree: false,
      });
    });
  });

  describe('idempotency - duplicate detection', () => {
    it('returns existing result when called twice with same idempotencyKey', async () => {
      const t = getConvexTest();
      const asUser = t.withIdentity({ subject: 'user-8', email: 'user8@test.com' });

      const user = await createUser(asUser, { workosUserId: 'user-8' });
      if (!user) throw new Error('Failed to create user');

      const profile = await createBusinessProfile(asUser, { userId: 'user-8' });
      if (!profile) throw new Error('Failed to create profile');

      const idempotencyKey = 'test-idempotency-1';

      // First call
      const result1 = await asUser.run(ctx =>
        ctx.runMutation(internal.billing.usage.mutations.consume, {
          event: {
            eventType: 'QUIZ_CREATE',
            userId: user.workosUserId,
            businessProfileId: profile._id,
            idempotencyKey,
          },
        })
      );

      // Second call with same idempotency key
      const result2 = await asUser.run(ctx =>
        ctx.runMutation(internal.billing.usage.mutations.consume, {
          event: {
            eventType: 'QUIZ_CREATE',
            userId: user.workosUserId,
            businessProfileId: profile._id,
            idempotencyKey,
          },
        })
      );

      // Results should be identical
      expect(result1).toEqual(result2);
      expect(result1.eventType).toBe('QUIZ_CREATE');
      expect(result1.isFree).toBe(false);

      // Should only have one row in database
      const events = await asUser.run(async ctx => {
        return ctx.db
          .query('usageEvents')
          .withIndex('by_user', q => q.eq('userId', user.workosUserId))
          .collect();
      });

      expect(events).toHaveLength(1);
      expect(events[0]?.idempotencyKey).toBe(idempotencyKey);
      // Verify returned result matches database
      expect(result1.aiCredits).toBe(events[0]?.aiCredits);
      expect(result1.leads).toBe(events[0]?.leads);
    });

    it('creates separate events when called with different idempotencyKeys', async () => {
      const t = getConvexTest();
      const asUser = t.withIdentity({ subject: 'user-9', email: 'user9@test.com' });

      const user = await createUser(asUser, { workosUserId: 'user-9' });
      if (!user) throw new Error('Failed to create user');

      const quiz = await createQuiz(asUser, { userId: 'user-9' });
      if (!quiz) throw new Error('Failed to create quiz');

      // Call with different idempotency keys
      const result1 = await asUser.run(ctx =>
        ctx.runMutation(internal.billing.usage.mutations.consume, {
          event: {
            eventType: 'EDITOR_CHAT_TOOL',
            userId: user.workosUserId,
            businessProfileId: quiz.businessProfileId,
            quizId: quiz._id,
            idempotencyKey: 'chat-1',
          },
        })
      );

      const result2 = await asUser.run(ctx =>
        ctx.runMutation(internal.billing.usage.mutations.consume, {
          event: {
            eventType: 'EDITOR_CHAT_TOOL',
            userId: user.workosUserId,
            businessProfileId: quiz.businessProfileId,
            quizId: quiz._id,
            idempotencyKey: 'chat-2',
          },
        })
      );

      // Both should return the same cost structure (but are separate events)
      expect(result1).toMatchObject({
        eventType: 'EDITOR_CHAT_TOOL',
        aiCredits: NOMINAL_COSTS.EDITOR_CHAT_TOOL.aiCredits,
        leads: 0,
      });
      expect(result2).toMatchObject({
        eventType: 'EDITOR_CHAT_TOOL',
        aiCredits: NOMINAL_COSTS.EDITOR_CHAT_TOOL.aiCredits,
        leads: 0,
      });

      // Should have TWO rows in database
      const events = await asUser.run(async ctx => {
        return ctx.db
          .query('usageEvents')
          .withIndex('by_user', q => q.eq('userId', user.workosUserId))
          .collect();
      });

      expect(events).toHaveLength(2);
      const keys = events.map(e => e.idempotencyKey).sort();
      expect(keys).toEqual(['chat-1', 'chat-2']);
    });
  });

  describe('forceFree override - explicit free events', () => {
    it('sets all costs to zero and isFree=true when forceFree is true', async () => {
      const t = getConvexTest();
      const asUser = t.withIdentity({ subject: 'user-12', email: 'user12@test.com' });

      const user = await createUser(asUser, { workosUserId: 'user-12' });
      if (!user) throw new Error('Failed to create user');

      const profile = await createBusinessProfile(asUser, { userId: 'user-12' });
      if (!profile) throw new Error('Failed to create profile');

      const result = await asUser.run(ctx =>
        ctx.runMutation(internal.billing.usage.mutations.consume, {
          event: {
            eventType: 'QUIZ_CREATE',
            userId: user.workosUserId,
            businessProfileId: profile._id,
            idempotencyKey: 'force-free-1',
            forceFree: true,
          },
        })
      );

      // Should override nominal cost (15 AI credits) to zero
      expect(result).toMatchObject({
        eventType: 'QUIZ_CREATE',
        aiCredits: 0,
        leads: 0,
        isFree: true,
      });

      // Verify in database
      const events = await asUser.run(async ctx => {
        return ctx.db
          .query('usageEvents')
          .withIndex('by_user', q => q.eq('userId', user.workosUserId))
          .collect();
      });

      expect(events).toHaveLength(1);
      expect(events[0]).toMatchObject({
        aiCredits: 0,
        leads: 0,
        isFree: true,
      });
    });

    it('applies forceFree to LEAD_CAPTURED event', async () => {
      const t = getConvexTest();
      const asUser = t.withIdentity({ subject: 'user-13', email: 'user13@test.com' });

      const user = await createUser(asUser, { workosUserId: 'user-13' });
      if (!user) throw new Error('Failed to create user');

      const quiz = await createQuiz(asUser, { userId: 'user-13' });
      if (!quiz) throw new Error('Failed to create quiz');

      const result = await asUser.run(ctx =>
        ctx.runMutation(internal.billing.usage.mutations.consume, {
          event: {
            eventType: 'LEAD_CAPTURED',
            userId: user.workosUserId,
            businessProfileId: quiz.businessProfileId,
            quizId: quiz._id,
            idempotencyKey: 'force-free-lead-1',
            forceFree: true,
          },
        })
      );

      // Should override nominal cost (1 lead) to zero
      expect(result).toMatchObject({
        eventType: 'LEAD_CAPTURED',
        aiCredits: 0,
        leads: 0,
        isFree: true,
      });
    });

    it('applies forceFree to EDITOR_CHAT_TOOL event', async () => {
      const t = getConvexTest();
      const asUser = t.withIdentity({ subject: 'user-14', email: 'user14@test.com' });

      const user = await createUser(asUser, { workosUserId: 'user-14' });
      if (!user) throw new Error('Failed to create user');

      const quiz = await createQuiz(asUser, { userId: 'user-14' });
      if (!quiz) throw new Error('Failed to create quiz');

      const result = await asUser.run(ctx =>
        ctx.runMutation(internal.billing.usage.mutations.consume, {
          event: {
            eventType: 'EDITOR_CHAT_TOOL',
            userId: user.workosUserId,
            businessProfileId: quiz.businessProfileId,
            quizId: quiz._id,
            idempotencyKey: 'force-free-chat-1',
            forceFree: true,
          },
        })
      );

      // Should override nominal cost (3 AI credits) to zero
      expect(result).toMatchObject({
        eventType: 'EDITOR_CHAT_TOOL',
        aiCredits: 0,
        leads: 0,
        isFree: true,
      });
    });

    it('forceFree does not affect idempotency - duplicate calls return same result', async () => {
      const t = getConvexTest();
      const asUser = t.withIdentity({ subject: 'user-15', email: 'user15@test.com' });

      const user = await createUser(asUser, { workosUserId: 'user-15' });
      if (!user) throw new Error('Failed to create user');

      const idempotencyKey = 'force-free-idempotency-1';

      // First call with forceFree
      const result1 = await asUser.run(ctx =>
        ctx.runMutation(internal.billing.usage.mutations.consume, {
          event: {
            eventType: 'PROFILE_CREATE',
            userId: user.workosUserId,
            idempotencyKey,
            forceFree: true,
          },
        })
      );

      expect(result1.isFree).toBe(true);
      expect(result1.aiCredits).toBe(0);

      // Second call - should return existing result
      const result2 = await asUser.run(ctx =>
        ctx.runMutation(internal.billing.usage.mutations.consume, {
          event: {
            eventType: 'PROFILE_CREATE',
            userId: user.workosUserId,
            idempotencyKey,
            forceFree: true,
          },
        })
      );

      expect(result1).toEqual(result2);

      // Only one event in database
      const events = await asUser.run(async ctx => {
        return ctx.db
          .query('usageEvents')
          .withIndex('by_user', q => q.eq('userId', user.workosUserId))
          .collect();
      });

      expect(events).toHaveLength(1);
    });
  });

  describe('watermark freebies - 100 lifetime free leads per quiz', () => {
    it('gives free lead when watermark is ON and 0 prior free leads', async () => {
      const t = getConvexTest();
      const asUser = t.withIdentity({ subject: 'user-16', email: 'user16@test.com' });

      const user = await createUser(asUser, { workosUserId: 'user-16' });
      if (!user) throw new Error('Failed to create user');

      const quiz = await createQuiz(asUser, { userId: 'user-16' });
      if (!quiz) throw new Error('Failed to create quiz');

      // Create release with watermark ON
      const release = await createRelease(asUser, {
        quizId: quiz._id,
        displayAeryLogo: true,
      });
      if (!release) throw new Error('Failed to create release');

      // Set as active release
      await asUser.run(async ctx => {
        await ctx.db.patch(quiz._id, { activeReleaseId: release._id });
      });

      const result = await asUser.run(ctx =>
        ctx.runMutation(internal.billing.usage.mutations.consume, {
          event: {
            eventType: 'LEAD_CAPTURED',
            userId: user.workosUserId,
            businessProfileId: quiz.businessProfileId,
            quizId: quiz._id,
            idempotencyKey: 'watermark-free-1',
          },
        })
      );

      expect(result).toMatchObject({
        eventType: 'LEAD_CAPTURED',
        aiCredits: 0,
        leads: 0,
        isFree: true, // Should be free with watermark ON
      });
    });

    it('gives free lead when watermark is ON and 99 prior free leads (100th is still free)', async () => {
      const t = getConvexTest();
      const asUser = t.withIdentity({ subject: 'user-17', email: 'user17@test.com' });

      const user = await createUser(asUser, { workosUserId: 'user-17' });
      if (!user) throw new Error('Failed to create user');

      const quiz = await createQuiz(asUser, { userId: 'user-17' });
      if (!quiz) throw new Error('Failed to create quiz');

      const release = await createRelease(asUser, {
        quizId: quiz._id,
        displayAeryLogo: true,
      });
      if (!release) throw new Error('Failed to create release');

      await asUser.run(async ctx => {
        await ctx.db.patch(quiz._id, { activeReleaseId: release._id });
      });

      // Simulate 99 prior free LEAD_CAPTURED events
      await asUser.run(async ctx => {
        for (let i = 0; i < 99; i++) {
          await ctx.db.insert('usageEvents', {
            userId: user.workosUserId,
            businessProfileId: quiz.businessProfileId,
            quizId: quiz._id,
            eventType: 'LEAD_CAPTURED',
            aiCredits: 0,
            leads: 0,
            isFree: true, // Free leads
            idempotencyKey: `watermark-free-${i}`,
          });
        }
      });

      const result = await asUser.run(ctx =>
        ctx.runMutation(internal.billing.usage.mutations.consume, {
          event: {
            eventType: 'LEAD_CAPTURED',
            userId: user.workosUserId,
            businessProfileId: quiz.businessProfileId,
            quizId: quiz._id,
            idempotencyKey: 'watermark-free-100',
          },
        })
      );

      // 100th lead should still be free (0-99 prior + this one = 100 total)
      expect(result).toMatchObject({
        eventType: 'LEAD_CAPTURED',
        aiCredits: 0,
        leads: 0,
        isFree: true,
      });
    });

    it('charges for lead when watermark is ON but 100 prior free leads (exhausted)', async () => {
      const t = getConvexTest();
      const asUser = t.withIdentity({ subject: 'user-18', email: 'user18@test.com' });

      const user = await createUser(asUser, { workosUserId: 'user-18' });
      if (!user) throw new Error('Failed to create user');

      const quiz = await createQuiz(asUser, { userId: 'user-18' });
      if (!quiz) throw new Error('Failed to create quiz');

      const release = await createRelease(asUser, {
        quizId: quiz._id,
        displayAeryLogo: true,
      });
      if (!release) throw new Error('Failed to create release');

      await asUser.run(async ctx => {
        await ctx.db.patch(quiz._id, { activeReleaseId: release._id });
      });

      // Simulate 100 prior free LEAD_CAPTURED events (exhausted)
      await asUser.run(async ctx => {
        for (let i = 0; i < 100; i++) {
          await ctx.db.insert('usageEvents', {
            userId: user.workosUserId,
            businessProfileId: quiz.businessProfileId,
            quizId: quiz._id,
            eventType: 'LEAD_CAPTURED',
            aiCredits: 0,
            leads: 0,
            isFree: true,
            idempotencyKey: `watermark-free-${i}`,
          });
        }
      });

      const result = await asUser.run(ctx =>
        ctx.runMutation(internal.billing.usage.mutations.consume, {
          event: {
            eventType: 'LEAD_CAPTURED',
            userId: user.workosUserId,
            businessProfileId: quiz.businessProfileId,
            quizId: quiz._id,
            idempotencyKey: 'watermark-exhausted-1',
          },
        })
      );

      // 101st lead should be charged (freebies exhausted)
      expect(result).toMatchObject({
        eventType: 'LEAD_CAPTURED',
        aiCredits: 0,
        leads: 1,
        isFree: false,
      });
    });

    it('charges for lead when watermark is OFF regardless of free lead count', async () => {
      const t = getConvexTest();
      const asUser = t.withIdentity({ subject: 'user-19', email: 'user19@test.com' });

      const user = await createUser(asUser, { workosUserId: 'user-19' });
      if (!user) throw new Error('Failed to create user');

      const quiz = await createQuiz(asUser, { userId: 'user-19' });
      if (!quiz) throw new Error('Failed to create quiz');

      // Create release with watermark OFF
      const release = await createRelease(asUser, {
        quizId: quiz._id,
        displayAeryLogo: false,
      });
      if (!release) throw new Error('Failed to create release');

      await asUser.run(async ctx => {
        await ctx.db.patch(quiz._id, { activeReleaseId: release._id });
      });

      // Simulate 50 prior free leads (from when watermark was ON)
      await asUser.run(async ctx => {
        for (let i = 0; i < 50; i++) {
          await ctx.db.insert('usageEvents', {
            userId: user.workosUserId,
            businessProfileId: quiz.businessProfileId,
            quizId: quiz._id,
            eventType: 'LEAD_CAPTURED',
            aiCredits: 0,
            leads: 0,
            isFree: true,
            idempotencyKey: `watermark-free-${i}`,
          });
        }
      });

      const result = await asUser.run(ctx =>
        ctx.runMutation(internal.billing.usage.mutations.consume, {
          event: {
            eventType: 'LEAD_CAPTURED',
            userId: user.workosUserId,
            businessProfileId: quiz.businessProfileId,
            quizId: quiz._id,
            idempotencyKey: 'watermark-off-1',
          },
        })
      );

      // Should charge because watermark is OFF (regardless of count)
      expect(result).toMatchObject({
        eventType: 'LEAD_CAPTURED',
        aiCredits: 0,
        leads: 1,
        isFree: false,
      });
    });

    it('respects watermark toggle: ON→free, OFF→charged, ON→free', async () => {
      const t = getConvexTest();
      const asUser = t.withIdentity({ subject: 'user-20', email: 'user20@test.com' });

      const user = await createUser(asUser, { workosUserId: 'user-20' });
      if (!user) throw new Error('Failed to create user');

      const quiz = await createQuiz(asUser, { userId: 'user-20' });
      if (!quiz) throw new Error('Failed to create quiz');

      // Create release with watermark ON
      const release1 = await createRelease(asUser, {
        quizId: quiz._id,
        displayAeryLogo: true,
      });
      if (!release1) throw new Error('Failed to create release');

      await asUser.run(async ctx => {
        await ctx.db.patch(quiz._id, { activeReleaseId: release1._id });
      });

      // Simulate 80 prior free leads with watermark ON
      await asUser.run(async ctx => {
        for (let i = 0; i < 80; i++) {
          await ctx.db.insert('usageEvents', {
            userId: user.workosUserId,
            businessProfileId: quiz.businessProfileId,
            quizId: quiz._id,
            eventType: 'LEAD_CAPTURED',
            aiCredits: 0,
            leads: 0,
            isFree: true,
            idempotencyKey: `watermark-free-${i}`,
          });
        }
      });

      // Lead #81 - watermark ON → should be FREE (81st free lead)
      const result1 = await asUser.run(ctx =>
        ctx.runMutation(internal.billing.usage.mutations.consume, {
          event: {
            eventType: 'LEAD_CAPTURED',
            userId: user.workosUserId,
            businessProfileId: quiz.businessProfileId,
            quizId: quiz._id,
            idempotencyKey: 'toggle-1',
          },
        })
      );

      expect(result1).toMatchObject({
        isFree: true,
        leads: 0,
      });

      // Turn watermark OFF
      const release2 = await createRelease(asUser, {
        quizId: quiz._id,
        displayAeryLogo: false,
      });
      if (!release2) throw new Error('Failed to create release 2');

      await asUser.run(async ctx => {
        await ctx.db.patch(quiz._id, { activeReleaseId: release2._id });
      });

      // Lead #82 - watermark OFF → should be CHARGED
      const result2 = await asUser.run(ctx =>
        ctx.runMutation(internal.billing.usage.mutations.consume, {
          event: {
            eventType: 'LEAD_CAPTURED',
            userId: user.workosUserId,
            businessProfileId: quiz.businessProfileId,
            quizId: quiz._id,
            idempotencyKey: 'toggle-2',
          },
        })
      );

      expect(result2).toMatchObject({
        isFree: false,
        leads: 1,
      });

      // Turn watermark back ON
      const release3 = await createRelease(asUser, {
        quizId: quiz._id,
        displayAeryLogo: true,
      });
      if (!release3) throw new Error('Failed to create release 3');

      await asUser.run(async ctx => {
        await ctx.db.patch(quiz._id, { activeReleaseId: release3._id });
      });

      // Lead #83 - watermark ON again → should be FREE (82nd free lead, since we only count isFree=true)
      const result3 = await asUser.run(ctx =>
        ctx.runMutation(internal.billing.usage.mutations.consume, {
          event: {
            eventType: 'LEAD_CAPTURED',
            userId: user.workosUserId,
            businessProfileId: quiz.businessProfileId,
            quizId: quiz._id,
            idempotencyKey: 'toggle-3',
          },
        })
      );

      expect(result3).toMatchObject({
        isFree: true,
        leads: 0,
      });

      // Verify final state: 82 free leads total (80 + lead#81 + lead#83)
      const events = await asUser.run(async ctx => {
        return ctx.db
          .query('usageEvents')
          .withIndex('by_quiz', q => q.eq('quizId', quiz._id))
          .collect();
      });

      const freeCount = events.filter(e => e.isFree && e.eventType === 'LEAD_CAPTURED').length;
      expect(freeCount).toBe(82); // 80 setup + 2 free leads (1st and 3rd)
    });
  });

  describe('weekly preview freebies - 30 free previews per PST week per user', () => {
    it('gives free preview for first preview of the week', async () => {
      const t = getConvexTest();
      const asUser = t.withIdentity({ subject: 'user-21', email: 'user21@test.com' });

      const user = await createUser(asUser, { workosUserId: 'user-21' });
      if (!user) throw new Error('Failed to create user');

      const quiz = await createQuiz(asUser, { userId: 'user-21' });
      if (!quiz) throw new Error('Failed to create quiz');

      const result = await asUser.run(ctx =>
        ctx.runMutation(internal.billing.usage.mutations.consume, {
          event: {
            eventType: 'PREVIEW_RESULT',
            userId: user.workosUserId,
            businessProfileId: quiz.businessProfileId,
            quizId: quiz._id,
            idempotencyKey: 'preview-week-1',
          },
        })
      );

      expect(result).toMatchObject({
        eventType: 'PREVIEW_RESULT',
        aiCredits: 0,
        leads: 0,
        isFree: true,
      });
    });

    it('gives free preview for 30th preview of the week (exactly at limit)', async () => {
      const t = getConvexTest();
      const asUser = t.withIdentity({ subject: 'user-22', email: 'user22@test.com' });

      const user = await createUser(asUser, { workosUserId: 'user-22' });
      if (!user) throw new Error('Failed to create user');

      const quiz = await createQuiz(asUser, { userId: 'user-22' });
      if (!quiz) throw new Error('Failed to create quiz');

      // Simulate 29 prior PREVIEW_RESULT events this week
      await asUser.run(async ctx => {
        for (let i = 0; i < 29; i++) {
          await ctx.db.insert('usageEvents', {
            userId: user.workosUserId,
            businessProfileId: quiz.businessProfileId,
            quizId: quiz._id,
            eventType: 'PREVIEW_RESULT',
            aiCredits: 0,
            leads: 0,
            isFree: true,
            idempotencyKey: `preview-week-${i}`,
          });
        }
      });

      const result = await asUser.run(ctx =>
        ctx.runMutation(internal.billing.usage.mutations.consume, {
          event: {
            eventType: 'PREVIEW_RESULT',
            userId: user.workosUserId,
            businessProfileId: quiz.businessProfileId,
            quizId: quiz._id,
            idempotencyKey: 'preview-week-30',
          },
        })
      );

      // 30th preview should still be free
      expect(result).toMatchObject({
        eventType: 'PREVIEW_RESULT',
        aiCredits: 0,
        leads: 0,
        isFree: true,
      });
    });

    it('charges for 31st preview of the week (exhausted)', async () => {
      const t = getConvexTest();
      const asUser = t.withIdentity({ subject: 'user-23', email: 'user23@test.com' });

      const user = await createUser(asUser, { workosUserId: 'user-23' });
      if (!user) throw new Error('Failed to create user');

      const quiz = await createQuiz(asUser, { userId: 'user-23' });
      if (!quiz) throw new Error('Failed to create quiz');

      // Simulate 30 prior PREVIEW_RESULT events this week (exhausted)
      await asUser.run(async ctx => {
        for (let i = 0; i < 30; i++) {
          await ctx.db.insert('usageEvents', {
            userId: user.workosUserId,
            businessProfileId: quiz.businessProfileId,
            quizId: quiz._id,
            eventType: 'PREVIEW_RESULT',
            aiCredits: 0,
            leads: 0,
            isFree: true,
            idempotencyKey: `preview-week-${i}`,
          });
        }
      });

      const result = await asUser.run(ctx =>
        ctx.runMutation(internal.billing.usage.mutations.consume, {
          event: {
            eventType: 'PREVIEW_RESULT',
            userId: user.workosUserId,
            businessProfileId: quiz.businessProfileId,
            quizId: quiz._id,
            idempotencyKey: 'preview-week-31',
          },
        })
      );

      // 31st preview should be charged
      expect(result).toMatchObject({
        eventType: 'PREVIEW_RESULT',
        aiCredits: 3, // Nominal cost
        leads: 0,
        isFree: false,
      });
    });

    it('counts previews across multiple quizzes toward same user limit', async () => {
      const t = getConvexTest();
      const asUser = t.withIdentity({ subject: 'user-24', email: 'user24@test.com' });

      const user = await createUser(asUser, { workosUserId: 'user-24' });
      if (!user) throw new Error('Failed to create user');

      const quiz1 = await createQuiz(asUser, { userId: 'user-24' });
      if (!quiz1) throw new Error('Failed to create quiz 1');

      const quiz2 = await createQuiz(asUser, { userId: 'user-24' });
      if (!quiz2) throw new Error('Failed to create quiz 2');

      // Simulate 29 previews on quiz1 this week
      await asUser.run(async ctx => {
        for (let i = 0; i < 29; i++) {
          await ctx.db.insert('usageEvents', {
            userId: user.workosUserId,
            businessProfileId: quiz1.businessProfileId,
            quizId: quiz1._id,
            eventType: 'PREVIEW_RESULT',
            aiCredits: 0,
            leads: 0,
            isFree: true,
            idempotencyKey: `preview-quiz1-${i}`,
          });
        }
      });

      // 30th preview on quiz2 should still be FREE (across quizzes, same user)
      const result30 = await asUser.run(ctx =>
        ctx.runMutation(internal.billing.usage.mutations.consume, {
          event: {
            eventType: 'PREVIEW_RESULT',
            userId: user.workosUserId,
            businessProfileId: quiz2.businessProfileId,
            quizId: quiz2._id,
            idempotencyKey: 'preview-quiz2-30',
          },
        })
      );

      expect(result30).toMatchObject({
        isFree: true,
        aiCredits: 0,
      });

      // 31st preview on quiz2 should be CHARGED (exhausted across quizzes)
      const result31 = await asUser.run(ctx =>
        ctx.runMutation(internal.billing.usage.mutations.consume, {
          event: {
            eventType: 'PREVIEW_RESULT',
            userId: user.workosUserId,
            businessProfileId: quiz2.businessProfileId,
            quizId: quiz2._id,
            idempotencyKey: 'preview-quiz2-31',
          },
        })
      );

      expect(result31).toMatchObject({
        isFree: false,
        aiCredits: 3,
      });
    });

    // NOTE: Week boundary reset test omitted
    // We cannot test week boundary resets in integration tests because Convex's
    // _creationTime is set server-side and cannot be mocked with vi.setSystemTime().
    // The week filtering logic is covered by:
    // 1. getPstWeekRange() unit tests in utils.test.ts
    // 2. The 4 tests above that prove the counting and limit logic work correctly
    // 3. Manual testing in staging/production
  });
});
