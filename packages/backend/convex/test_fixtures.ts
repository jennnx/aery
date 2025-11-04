/**
 * Test fixtures for creating test data
 *
 * Simple factory functions with sensible defaults and override support.
 */

import { createDefaultQuizDraft } from '@aery/types';
import { faker } from '@faker-js/faker';
import type { Id, TableNames } from './_generated/dataModel';
import type { getConvexTest } from './test.setup';

type TestHelper = ReturnType<typeof getConvexTest>;
// Also accept the identity-scoped version
type TestHelperWithIdentity = ReturnType<TestHelper['withIdentity']>;
type AnyTestHelper = TestHelper | TestHelperWithIdentity;

/**
 * Create a fake but valid-looking Convex ID for testing
 */
export function createFakeId<TableName extends TableNames>(_table: TableName): Id<TableName> {
  // Convex IDs start with a prefix like 'jx7' followed by hex characters
  return `jx7${faker.string.hexadecimal({ length: 24, casing: 'lower', prefix: '' })}` as Id<TableName>;
}

/**
 * Create a user in the database
 * Required for auth to work in tests
 *
 * By default, creates a user with a sensible billing period:
 * - currentPeriodStart: 10 days ago
 * - currentPeriodEnd: 20 days from now
 *
 * This allows billing usage tests to work without extra setup.
 */
export async function createUser(
  t: AnyTestHelper,
  overrides?: {
    workosUserId?: string;
    isOnboarded?: boolean;
    activeBusinessProfileId?: Id<'businessProfiles'> | null;
    currentPeriodStart?: number;
    currentPeriodEnd?: number;
  }
) {
  const now = Date.now();
  const defaultPeriodStart = now - 10 * 24 * 60 * 60 * 1000; // 10 days ago
  const defaultPeriodEnd = now + 20 * 24 * 60 * 60 * 1000; // 20 days from now

  return await t.run(async ctx => {
    const id = await ctx.db.insert('users', {
      workosUserId: overrides?.workosUserId ?? 'test-user',
      isOnboarded: overrides?.isOnboarded ?? true,
      activeBusinessProfileId: overrides?.activeBusinessProfileId ?? null,
      currentPeriodStart: overrides?.currentPeriodStart ?? defaultPeriodStart,
      currentPeriodEnd: overrides?.currentPeriodEnd ?? defaultPeriodEnd,
    });
    return ctx.db.get(id);
  });
}

/**
 * Create a business profile
 */
export async function createBusinessProfile(
  t: AnyTestHelper,
  overrides?: {
    userId?: string;
    name?: string;
    summary?: string;
    isDeleted?: boolean;
  }
) {
  return await t.run(async ctx => {
    const id = await ctx.db.insert('businessProfiles', {
      userId: overrides?.userId ?? 'test-user',
      name: overrides?.name ?? 'Test Business',
      summary: overrides?.summary ?? 'Test business summary',
      isDeleted: overrides?.isDeleted ?? false,
    });
    return ctx.db.get(id);
  });
}

/**
 * Create a quiz
 */
export async function createQuiz(
  t: AnyTestHelper,
  overrides?: {
    title?: string;
    purpose?: string;
    businessProfileId?: Id<'businessProfiles'>;
    userId?: string;
    slug?: string;
    activeReleaseId?: Id<'quizReleases'> | null;
    creationJobId?: Id<'_scheduled_functions'> | null;
  }
) {
  return await t.run(async ctx => {
    // If no businessProfileId provided, create one
    let businessProfileId = overrides?.businessProfileId;
    if (!businessProfileId) {
      businessProfileId = await ctx.db.insert('businessProfiles', {
        userId: overrides?.userId ?? 'test-user',
        name: 'Test Business',
        summary: 'Test summary',
        isDeleted: false,
      });
    }

    const id = await ctx.db.insert('quizzes', {
      title: overrides?.title ?? 'Test Quiz',
      purpose: overrides?.purpose ?? 'Test purpose',
      businessProfileId,
      userId: overrides?.userId ?? 'test-user',
      slug: overrides?.slug ?? `test-quiz-${Date.now()}`,
      activeReleaseId: overrides?.activeReleaseId ?? null,
      creationJobId: overrides?.creationJobId ?? null,
      isDeleted: false,
    });
    return ctx.db.get(id);
  });
}

/**
 * Create a quiz draft
 */
export async function createDraft(
  t: AnyTestHelper,
  overrides?: {
    quizId?: Id<'quizzes'>;
    updatedBy?: string;
    payload?: {
      Q?: Array<{ id: string; type: string; prompt: string; [key: string]: unknown }>;
      C?: unknown;
      results?: unknown;
    };
  }
) {
  return await t.run(async ctx => {
    // If no quizId provided, create a quiz
    let quizId = overrides?.quizId;
    if (!quizId) {
      const businessProfileId = await ctx.db.insert('businessProfiles', {
        userId: 'test-user',
        name: 'Test Business',
        summary: 'Test summary',
        isDeleted: false,
      });
      quizId = await ctx.db.insert('quizzes', {
        title: 'Test Quiz',
        purpose: 'Test purpose',
        businessProfileId,
        userId: 'test-user',
        slug: `test-quiz-${Date.now()}`,
        activeReleaseId: null,
        creationJobId: null,
        isDeleted: false,
      });
    }

    const id = await ctx.db.insert('quizDrafts', {
      quizId,
      updatedAt: Date.now(),
      updatedBy: overrides?.updatedBy ?? 'test-user',
      payload: overrides?.payload ?? {
        ...createDefaultQuizDraft(),
        Q: [{ id: 'q1', type: 'single', prompt: 'Default question' }],
      },
    });
    return ctx.db.get(id);
  });
}

/**
 * Create a quiz release
 */
export async function createRelease(
  t: AnyTestHelper,
  overrides?: {
    quizId?: Id<'quizzes'>;
    version?: number;
    publishedBy?: string;
    payload?: unknown;
    displayAeryLogo?: boolean;
  }
) {
  return await t.run(async ctx => {
    // If no quizId provided, create a quiz
    let quizId = overrides?.quizId;
    if (!quizId) {
      const businessProfileId = await ctx.db.insert('businessProfiles', {
        userId: 'test-user',
        name: 'Test Business',
        summary: 'Test summary',
        isDeleted: false,
      });
      quizId = await ctx.db.insert('quizzes', {
        title: 'Test Quiz',
        purpose: 'Test purpose',
        businessProfileId,
        userId: 'test-user',
        slug: `test-quiz-${Date.now()}`,
        activeReleaseId: null,
        creationJobId: null,
        isDeleted: false,
      });
    }

    // Create payload with displayAeryLogo override if provided
    let payload = overrides?.payload;
    if (!payload) {
      payload = {
        ...createDefaultQuizDraft(),
        Q: [{ id: 'q1', type: 'single', prompt: 'Default question' }],
      };
      // Apply displayAeryLogo override if specified
      if (overrides?.displayAeryLogo !== undefined) {
        (payload as { C: { displayAeryLogo: boolean } }).C.displayAeryLogo =
          overrides.displayAeryLogo;
      }
    }

    const id = await ctx.db.insert('quizReleases', {
      quizId,
      version: overrides?.version ?? 1,
      publishedAt: Date.now(),
      publishedBy: overrides?.publishedBy ?? 'test-user',
      payload,
    });
    return ctx.db.get(id);
  });
}

/**
 * Create a quiz edit chat
 */
export async function createChat(
  t: AnyTestHelper,
  overrides?: {
    quizId?: Id<'quizzes'>;
    title?: string;
    totalTokenCount?: number;
    withMessages?: number;
  }
) {
  return await t.run(async ctx => {
    // If no quizId provided, create a quiz
    let quizId = overrides?.quizId;
    if (!quizId) {
      const businessProfileId = await ctx.db.insert('businessProfiles', {
        userId: 'test-user',
        name: 'Test Business',
        summary: 'Test summary',
        isDeleted: false,
      });
      quizId = await ctx.db.insert('quizzes', {
        title: 'Test Quiz',
        purpose: 'Test purpose',
        businessProfileId,
        userId: 'test-user',
        slug: `test-quiz-${Date.now()}`,
        activeReleaseId: null,
        creationJobId: null,
        isDeleted: false,
      });
    }

    const chatId = await ctx.db.insert('quizEditChats', {
      quizId,
      title: overrides?.title ?? 'Test Chat',
      totalTokenCount: overrides?.totalTokenCount ?? 0,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });

    // Optionally create messages
    if (overrides?.withMessages) {
      for (let i = 0; i < overrides.withMessages; i++) {
        await ctx.db.insert('messages', {
          chatId,
          role: i % 2 === 0 ? 'user' : 'assistant',
          parts: [{ type: 'text', text: faker.lorem.sentence() }],
          createdAt: Date.now() + i,
          updatedAt: Date.now() + i,
        });
      }
    }

    return ctx.db.get(chatId);
  });
}

/**
 * Create a complete quiz setup (profile + quiz + draft + chat)
 * Useful when you need all related entities
 */
export async function createFullQuizSetup(
  t: AnyTestHelper,
  options?: {
    userId?: string;
    businessProfile?: Partial<Parameters<typeof createBusinessProfile>[1]>;
    quiz?: Partial<Parameters<typeof createQuiz>[1]>;
    draft?: Partial<Parameters<typeof createDraft>[1]>;
    chat?: Partial<Parameters<typeof createChat>[1]>;
  }
) {
  const userId = options?.userId ?? 'test-user';

  return await t.run(async ctx => {
    // Create business profile
    const businessProfileId = await ctx.db.insert('businessProfiles', {
      userId,
      name: options?.businessProfile?.name ?? 'Test Business',
      summary: options?.businessProfile?.summary ?? 'Test summary',
      isDeleted: options?.businessProfile?.isDeleted ?? false,
    });

    // Create quiz
    const quizId = await ctx.db.insert('quizzes', {
      title: options?.quiz?.title ?? 'Test Quiz',
      purpose: options?.quiz?.purpose ?? 'Test purpose',
      businessProfileId,
      userId,
      slug: options?.quiz?.slug ?? `test-quiz-${Date.now()}`,
      activeReleaseId: options?.quiz?.activeReleaseId ?? null,
      creationJobId: options?.quiz?.creationJobId ?? null,
      isDeleted: false,
    });

    // Create draft
    const draftId = await ctx.db.insert('quizDrafts', {
      quizId,
      updatedAt: Date.now(),
      updatedBy: options?.draft?.updatedBy ?? userId,
      payload: options?.draft?.payload ?? {
        ...createDefaultQuizDraft(),
        Q: [{ id: 'q1', type: 'single', prompt: 'Default question' }],
      },
    });

    // Create chat
    const chatId = await ctx.db.insert('quizEditChats', {
      quizId,
      title: options?.chat?.title ?? 'Test Chat',
      totalTokenCount: options?.chat?.totalTokenCount ?? 0,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });

    // Optionally create messages
    if (options?.chat?.withMessages) {
      for (let i = 0; i < options.chat.withMessages; i++) {
        await ctx.db.insert('messages', {
          chatId,
          role: i % 2 === 0 ? 'user' : 'assistant',
          parts: [{ type: 'text', text: faker.lorem.sentence() }],
          createdAt: Date.now() + i,
          updatedAt: Date.now() + i,
        });
      }
    }

    return {
      businessProfile: await ctx.db.get(businessProfileId),
      quiz: await ctx.db.get(quizId),
      draft: await ctx.db.get(draftId),
      chat: await ctx.db.get(chatId),
    };
  });
}
