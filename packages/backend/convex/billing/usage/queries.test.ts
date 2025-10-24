/**
 * Tests for billing usage queries
 *
 * Tests are organized by function:
 * 1. canPerformUsageEvent - Pre-flight checks for usage events
 */

import { describe, expect, it } from 'vitest';
import { internal } from '../../_generated/api';
import { getConvexTest } from '../../test.setup';
import { createBusinessProfile, createQuiz, createRelease, createUser } from '../../test_fixtures';

describe('billing usage queries', () => {
  describe('canPerformUsageEvent()', () => {
    describe('idempotency checks', () => {
      it('returns canPerform: true when idempotency key already exists', async () => {
        const t = getConvexTest();
        const asUser = t.withIdentity({ subject: 'user-1', email: 'user1@test.com' });

        const user = await createUser(asUser, { workosUserId: 'user-1' });
        if (!user) throw new Error('Failed to create user');

        const profile = await createBusinessProfile(asUser, { userId: 'user-1' });
        if (!profile) throw new Error('Failed to create profile');

        const idempotencyKey = 'test-idempotency-1';

        // First, consume an event
        await asUser.run(ctx =>
          ctx.runMutation(internal.billing.usage.mutations.consume, {
            event: {
              eventType: 'QUIZ_CREATE',
              userId: 'user-1',
              businessProfileId: profile._id,
              idempotencyKey,
            },
          })
        );

        // Check if we can perform the same event again (should say yes due to idempotency)
        const result = await asUser.run(ctx =>
          ctx.runQuery(internal.billing.usage.queries.canPerformUsageEvent, {
            event: {
              eventType: 'QUIZ_CREATE',
              userId: 'user-1',
              businessProfileId: profile._id,
              idempotencyKey,
            },
          })
        );

        expect(result).toEqual({ canPerform: true });
      });

      it('returns canPerform: false when new event would exceed limits', async () => {
        const t = getConvexTest();
        const asUser = t.withIdentity({ subject: 'user-2', email: 'user2@test.com' });

        const user = await createUser(asUser, { workosUserId: 'user-2' });
        if (!user) throw new Error('Failed to create user');

        const profile = await createBusinessProfile(asUser, { userId: 'user-2' });
        if (!profile) throw new Error('Failed to create profile');

        // Set user to launch plan (300 AI credits limit)
        await asUser.run(async ctx => {
          await ctx.db.patch(user._id, { planTier: 'launch' });
        });

        // Simulate consuming 290 AI credits already
        await asUser.run(async ctx => {
          for (let i = 0; i < 19; i++) {
            // 19 * 15 = 285 credits
            await ctx.db.insert('usageEvents', {
              userId: 'user-2',
              businessProfileId: profile._id,
              quizId: null,
              eventType: 'QUIZ_CREATE',
              aiCredits: 15,
              leads: 0,
              isFree: false,
              idempotencyKey: `existing-${i}`,
            });
          }
          // Add 5 more credits to push to 290
          await ctx.db.insert('usageEvents', {
            userId: 'user-2',
            businessProfileId: profile._id,
            quizId: null,
            eventType: 'MAGIC_EDIT_PAGE',
            aiCredits: 5,
            leads: 0,
            isFree: false,
            idempotencyKey: 'extra-usage',
          });
        });

        // Try to consume another QUIZ_CREATE (15 credits) - should fail (290 + 15 = 305 > 300)
        const result = await asUser.run(ctx =>
          ctx.runQuery(internal.billing.usage.queries.canPerformUsageEvent, {
            event: {
              eventType: 'QUIZ_CREATE',
              userId: 'user-2',
              businessProfileId: profile._id,
              idempotencyKey: 'new-quiz-create',
            },
          })
        );

        expect(result.canPerform).toBe(false);
        expect(result).toHaveProperty('message');
        if (!result.canPerform) {
          expect(result.message).toContain("You don't have enough AI credits");
          expect(result.message).toContain('300');
        }
      });
    });

    describe('forceFree override', () => {
      it('returns canPerform: true when forceFree is set, even if limits exceeded', async () => {
        const t = getConvexTest();
        const asUser = t.withIdentity({ subject: 'user-3', email: 'user3@test.com' });

        const user = await createUser(asUser, { workosUserId: 'user-3' });
        if (!user) throw new Error('Failed to create user');

        const profile = await createBusinessProfile(asUser, { userId: 'user-3' });
        if (!profile) throw new Error('Failed to create profile');

        // Set user to launch plan (300 AI credits limit)
        await asUser.run(async ctx => {
          await ctx.db.patch(user._id, { planTier: 'launch' });
        });

        // Simulate consuming 315 AI credits (over limit)
        await asUser.run(async ctx => {
          for (let i = 0; i < 21; i++) {
            // 21 * 15 = 315 credits (over limit)
            await ctx.db.insert('usageEvents', {
              userId: 'user-3',
              businessProfileId: profile._id,
              quizId: null,
              eventType: 'QUIZ_CREATE',
              aiCredits: 15,
              leads: 0,
              isFree: false,
              idempotencyKey: `existing-${i}`,
            });
          }
        });

        // Try with forceFree - should succeed
        const result = await asUser.run(ctx =>
          ctx.runQuery(internal.billing.usage.queries.canPerformUsageEvent, {
            event: {
              eventType: 'QUIZ_CREATE',
              userId: 'user-3',
              businessProfileId: profile._id,
              idempotencyKey: 'force-free-quiz',
              forceFree: true,
            },
          })
        );

        expect(result).toEqual({ canPerform: true });
      });
    });

    describe('plan limit checks', () => {
      it('allows event when within AI credits limit', async () => {
        const t = getConvexTest();
        const asUser = t.withIdentity({ subject: 'user-4', email: 'user4@test.com' });

        const user = await createUser(asUser, { workosUserId: 'user-4' });
        if (!user) throw new Error('Failed to create user');

        const profile = await createBusinessProfile(asUser, { userId: 'user-4' });
        if (!profile) throw new Error('Failed to create profile');

        // Set user to launch plan (300 AI credits limit)
        await asUser.run(async ctx => {
          await ctx.db.patch(user._id, { planTier: 'launch' });
        });

        // Simulate consuming 100 AI credits
        await asUser.run(async ctx => {
          for (let i = 0; i < 6; i++) {
            // 6 * 15 = 90 credits
            await ctx.db.insert('usageEvents', {
              userId: 'user-4',
              businessProfileId: profile._id,
              quizId: null,
              eventType: 'QUIZ_CREATE',
              aiCredits: 15,
              leads: 0,
              isFree: false,
              idempotencyKey: `existing-${i}`,
            });
          }
        });

        // Try another QUIZ_CREATE (15 credits) - should succeed (90 + 15 = 105 < 250)
        const result = await asUser.run(ctx =>
          ctx.runQuery(internal.billing.usage.queries.canPerformUsageEvent, {
            event: {
              eventType: 'QUIZ_CREATE',
              userId: 'user-4',
              businessProfileId: profile._id,
              idempotencyKey: 'new-quiz',
            },
          })
        );

        expect(result).toEqual({ canPerform: true });
      });

      it('blocks event when AI credits limit exceeded', async () => {
        const t = getConvexTest();
        const asUser = t.withIdentity({ subject: 'user-5', email: 'user5@test.com' });

        const user = await createUser(asUser, { workosUserId: 'user-5' });
        if (!user) throw new Error('Failed to create user');

        const profile = await createBusinessProfile(asUser, { userId: 'user-5' });
        if (!profile) throw new Error('Failed to create profile');

        // Set user to launch plan (300 AI credits limit)
        await asUser.run(async ctx => {
          await ctx.db.patch(user._id, { planTier: 'launch' });
        });

        // Simulate consuming 300 AI credits (at limit)
        await asUser.run(async ctx => {
          await ctx.db.insert('usageEvents', {
            userId: 'user-5',
            businessProfileId: profile._id,
            quizId: null,
            eventType: 'QUIZ_CREATE',
            aiCredits: 300,
            leads: 0,
            isFree: false,
            idempotencyKey: 'existing-usage',
          });
        });

        // Try another QUIZ_CREATE (15 credits) - should fail
        const result = await asUser.run(ctx =>
          ctx.runQuery(internal.billing.usage.queries.canPerformUsageEvent, {
            event: {
              eventType: 'QUIZ_CREATE',
              userId: 'user-5',
              businessProfileId: profile._id,
              idempotencyKey: 'new-quiz',
            },
          })
        );

        expect(result.canPerform).toBe(false);
        if (!result.canPerform) {
          expect(result.message).toContain("You don't have enough AI credits");
          expect(result.message).toContain('300');
        }
      });

      it('blocks event when leads limit exceeded', async () => {
        const t = getConvexTest();
        const asUser = t.withIdentity({ subject: 'user-6', email: 'user6@test.com' });

        const user = await createUser(asUser, { workosUserId: 'user-6' });
        if (!user) throw new Error('Failed to create user');

        const quiz = await createQuiz(asUser, { userId: 'user-6' });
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

        // Set user to launch plan (100 leads limit)
        await asUser.run(async ctx => {
          await ctx.db.patch(user._id, { planTier: 'launch' });
        });

        // Simulate consuming 100 leads (at limit)
        await asUser.run(async ctx => {
          for (let i = 0; i < 100; i++) {
            await ctx.db.insert('usageEvents', {
              userId: 'user-6',
              businessProfileId: quiz.businessProfileId,
              quizId: quiz._id,
              eventType: 'LEAD_CAPTURED',
              aiCredits: 0,
              leads: 1,
              isFree: false,
              idempotencyKey: `existing-lead-${i}`,
            });
          }
        });

        // Try another LEAD_CAPTURED - should fail
        const result = await asUser.run(ctx =>
          ctx.runQuery(internal.billing.usage.queries.canPerformUsageEvent, {
            event: {
              eventType: 'LEAD_CAPTURED',
              userId: 'user-6',
              businessProfileId: quiz.businessProfileId,
              quizId: quiz._id,
              idempotencyKey: 'new-lead',
            },
          })
        );

        expect(result.canPerform).toBe(false);
        if (!result.canPerform) {
          expect(result.message).toContain('monthly lead limit');
          expect(result.message).toContain('100');
        }
      });

      it('allows higher usage for scale plan (5000 AI credits limit)', async () => {
        const t = getConvexTest();
        const asUser = t.withIdentity({ subject: 'user-7', email: 'user7@test.com' });

        const user = await createUser(asUser, { workosUserId: 'user-7' });
        if (!user) throw new Error('Failed to create user');

        const profile = await createBusinessProfile(asUser, { userId: 'user-7' });
        if (!profile) throw new Error('Failed to create profile');

        // Set user to scale plan (5000 AI credits limit)
        await asUser.run(async ctx => {
          await ctx.db.patch(user._id, { planTier: 'scale' });
        });

        // Simulate consuming 1000 AI credits (well under scale limit but over launch)
        await asUser.run(async ctx => {
          await ctx.db.insert('usageEvents', {
            userId: 'user-7',
            businessProfileId: profile._id,
            quizId: null,
            eventType: 'QUIZ_CREATE',
            aiCredits: 1000,
            leads: 0,
            isFree: false,
            idempotencyKey: 'existing-usage',
          });
        });

        // Try another QUIZ_CREATE - should succeed (1000 + 15 = 1015 < 5000)
        const result = await asUser.run(ctx =>
          ctx.runQuery(internal.billing.usage.queries.canPerformUsageEvent, {
            event: {
              eventType: 'QUIZ_CREATE',
              userId: 'user-7',
              businessProfileId: profile._id,
              idempotencyKey: 'new-quiz',
            },
          })
        );

        expect(result).toEqual({ canPerform: true });
      });
    });

    describe('freebie logic integration', () => {
      it('allows watermark freebie lead when quiz has watermark ON and under 100 free leads', async () => {
        const t = getConvexTest();
        const asUser = t.withIdentity({ subject: 'user-8', email: 'user8@test.com' });

        const user = await createUser(asUser, { workosUserId: 'user-8' });
        if (!user) throw new Error('Failed to create user');

        const quiz = await createQuiz(asUser, { userId: 'user-8' });
        if (!quiz) throw new Error('Failed to create quiz');

        // Create release with watermark ON
        const release = await createRelease(asUser, {
          quizId: quiz._id,
          displayAeryLogo: true,
        });
        if (!release) throw new Error('Failed to create release');

        await asUser.run(async ctx => {
          await ctx.db.patch(quiz._id, { activeReleaseId: release._id });
        });

        // Set user to launch plan (100 leads limit)
        await asUser.run(async ctx => {
          await ctx.db.patch(user._id, { planTier: 'launch' });
        });

        // Simulate consuming 100 leads (at limit)
        await asUser.run(async ctx => {
          for (let i = 0; i < 100; i++) {
            await ctx.db.insert('usageEvents', {
              userId: 'user-8',
              businessProfileId: quiz.businessProfileId,
              quizId: quiz._id,
              eventType: 'LEAD_CAPTURED',
              aiCredits: 0,
              leads: 1,
              isFree: false,
              idempotencyKey: `existing-lead-${i}`,
            });
          }
        });

        // Try another LEAD_CAPTURED with watermark ON
        // Should succeed because it will be free (doesn't count against limit)
        const result = await asUser.run(ctx =>
          ctx.runQuery(internal.billing.usage.queries.canPerformUsageEvent, {
            event: {
              eventType: 'LEAD_CAPTURED',
              userId: 'user-8',
              businessProfileId: quiz.businessProfileId,
              quizId: quiz._id,
              idempotencyKey: 'watermark-free-lead',
            },
          })
        );

        expect(result).toEqual({ canPerform: true });
      });

      it('blocks lead when watermark freebies exhausted (100 free leads used)', async () => {
        const t = getConvexTest();
        const asUser = t.withIdentity({ subject: 'user-9', email: 'user9@test.com' });

        const user = await createUser(asUser, { workosUserId: 'user-9' });
        if (!user) throw new Error('Failed to create user');

        const quiz = await createQuiz(asUser, { userId: 'user-9' });
        if (!quiz) throw new Error('Failed to create quiz');

        // Create release with watermark ON
        const release = await createRelease(asUser, {
          quizId: quiz._id,
          displayAeryLogo: true,
        });
        if (!release) throw new Error('Failed to create release');

        await asUser.run(async ctx => {
          await ctx.db.patch(quiz._id, { activeReleaseId: release._id });
        });

        // Set user to launch plan (100 leads limit)
        await asUser.run(async ctx => {
          await ctx.db.patch(user._id, { planTier: 'launch' });
        });

        // Simulate 100 paid leads + 100 free watermark leads
        await asUser.run(async ctx => {
          for (let i = 0; i < 100; i++) {
            await ctx.db.insert('usageEvents', {
              userId: 'user-9',
              businessProfileId: quiz.businessProfileId,
              quizId: quiz._id,
              eventType: 'LEAD_CAPTURED',
              aiCredits: 0,
              leads: 1,
              isFree: false,
              idempotencyKey: `paid-lead-${i}`,
            });
          }
          for (let i = 0; i < 100; i++) {
            await ctx.db.insert('usageEvents', {
              userId: 'user-9',
              businessProfileId: quiz.businessProfileId,
              quizId: quiz._id,
              eventType: 'LEAD_CAPTURED',
              aiCredits: 0,
              leads: 0,
              isFree: true,
              idempotencyKey: `free-lead-${i}`,
            });
          }
        });

        // Try another LEAD_CAPTURED
        // Should fail because: watermark freebies exhausted (100) AND paid leads at limit (100 + 1 > 100)
        const result = await asUser.run(ctx =>
          ctx.runQuery(internal.billing.usage.queries.canPerformUsageEvent, {
            event: {
              eventType: 'LEAD_CAPTURED',
              userId: 'user-9',
              businessProfileId: quiz.businessProfileId,
              quizId: quiz._id,
              idempotencyKey: 'new-lead',
            },
          })
        );

        expect(result.canPerform).toBe(false);
        if (!result.canPerform) {
          expect(result.message).toContain('monthly lead limit');
        }
      });

      it('allows weekly preview freebie when under 30 previews this week', async () => {
        const t = getConvexTest();
        const asUser = t.withIdentity({ subject: 'user-10', email: 'user10@test.com' });

        const user = await createUser(asUser, { workosUserId: 'user-10' });
        if (!user) throw new Error('Failed to create user');

        const quiz = await createQuiz(asUser, { userId: 'user-10' });
        if (!quiz) throw new Error('Failed to create quiz');

        // Set user to launch plan (300 AI credits limit)
        await asUser.run(async ctx => {
          await ctx.db.patch(user._id, { planTier: 'launch' });
        });

        // Simulate consuming 300 AI credits (at limit)
        await asUser.run(async ctx => {
          await ctx.db.insert('usageEvents', {
            userId: 'user-10',
            businessProfileId: quiz.businessProfileId,
            quizId: null,
            eventType: 'QUIZ_CREATE',
            aiCredits: 300,
            leads: 0,
            isFree: false,
            idempotencyKey: 'existing-usage',
          });
        });

        // Try a PREVIEW_RESULT (3 AI credits)
        // Should succeed because it will be free (weekly freebie, doesn't count against limit)
        const result = await asUser.run(ctx =>
          ctx.runQuery(internal.billing.usage.queries.canPerformUsageEvent, {
            event: {
              eventType: 'PREVIEW_RESULT',
              userId: 'user-10',
              businessProfileId: quiz.businessProfileId,
              quizId: quiz._id,
              idempotencyKey: 'preview-1',
            },
          })
        );

        expect(result).toEqual({ canPerform: true });
      });

      it('blocks preview when weekly freebies exhausted (30 previews used)', async () => {
        const t = getConvexTest();
        const asUser = t.withIdentity({ subject: 'user-11', email: 'user11@test.com' });

        const user = await createUser(asUser, { workosUserId: 'user-11' });
        if (!user) throw new Error('Failed to create user');

        const quiz = await createQuiz(asUser, { userId: 'user-11' });
        if (!quiz) throw new Error('Failed to create quiz');

        // Set user to launch plan (300 AI credits limit)
        await asUser.run(async ctx => {
          await ctx.db.patch(user._id, { planTier: 'launch' });
        });

        // Simulate 30 free previews this week + 298 AI credits used
        await asUser.run(async ctx => {
          for (let i = 0; i < 30; i++) {
            await ctx.db.insert('usageEvents', {
              userId: 'user-11',
              businessProfileId: quiz.businessProfileId,
              quizId: quiz._id,
              eventType: 'PREVIEW_RESULT',
              aiCredits: 0,
              leads: 0,
              isFree: true,
              idempotencyKey: `free-preview-${i}`,
            });
          }
          // Add some paid usage to get close to limit (298 + 3 = 301 > 300)
          await ctx.db.insert('usageEvents', {
            userId: 'user-11',
            businessProfileId: quiz.businessProfileId,
            quizId: null,
            eventType: 'QUIZ_CREATE',
            aiCredits: 298,
            leads: 0,
            isFree: false,
            idempotencyKey: 'existing-usage',
          });
        });

        // Try another PREVIEW_RESULT (3 AI credits)
        // Should fail because: weekly freebies exhausted (30) AND would exceed limit (298 + 3 = 301 > 300)
        const result = await asUser.run(ctx =>
          ctx.runQuery(internal.billing.usage.queries.canPerformUsageEvent, {
            event: {
              eventType: 'PREVIEW_RESULT',
              userId: 'user-11',
              businessProfileId: quiz.businessProfileId,
              quizId: quiz._id,
              idempotencyKey: 'new-preview',
            },
          })
        );

        expect(result.canPerform).toBe(false);
        if (!result.canPerform) {
          expect(result.message).toContain("You don't have enough AI credits");
        }
      });
    });

    describe('error cases', () => {
      it('returns error message when user has no plan tier', async () => {
        const t = getConvexTest();
        const asUser = t.withIdentity({ subject: 'user-12', email: 'user12@test.com' });

        const user = await createUser(asUser, { workosUserId: 'user-12' });
        if (!user) throw new Error('Failed to create user');

        const profile = await createBusinessProfile(asUser, { userId: 'user-12' });
        if (!profile) throw new Error('Failed to create profile');

        // Remove plan tier
        await asUser.run(async ctx => {
          await ctx.db.patch(user._id, { planTier: undefined });
        });

        const result = await asUser.run(ctx =>
          ctx.runQuery(internal.billing.usage.queries.canPerformUsageEvent, {
            event: {
              eventType: 'QUIZ_CREATE',
              userId: 'user-12',
              businessProfileId: profile._id,
              idempotencyKey: 'test',
            },
          })
        );

        expect(result.canPerform).toBe(false);
        if (!result.canPerform) {
          expect(result.message).toContain('Unable to verify your plan status');
        }
      });
    });
  });
});
