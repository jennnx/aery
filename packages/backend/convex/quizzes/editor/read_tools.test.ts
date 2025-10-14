import { describe, expect, it } from 'vitest';
import { internal } from '../../_generated/api';
import { getConvexTest } from '../../test.setup';
import { createFullQuizSetup, createUser } from '../../test_fixtures';
import { computeHash } from './lib';

describe('Read Tools', () => {
  describe('readQuestions', () => {
    it('should return all questions and store hash', async () => {
      const t = getConvexTest();
      const asUser = t.withIdentity({ subject: 'user123' });

      await createUser(asUser, { workosUserId: 'user123' });
      const { chat, quiz } = await createFullQuizSetup(asUser, {
        userId: 'user123',
        quiz: { title: 'Test Quiz', purpose: 'Test purpose' },
      });
      if (!chat || !quiz) throw new Error('Setup failed');

      const result = await asUser.run(ctx =>
        ctx.runMutation(internal.quizzes.editor.read_tools.readQuestions, {
          chatId: chat._id,
          quizId: quiz._id,
        })
      );

      // Should return questions array
      expect(result.questions).toBeInstanceOf(Array);

      // Verify hash was stored
      const updatedChat = await asUser.run(ctx => ctx.db.get(chat._id));
      expect(updatedChat?.contextHashes?.questions).toBe(result.hash);

      // Verify hash matches computed hash
      const expectedHash = await computeHash(JSON.stringify(result.questions));
      expect(result.hash).toBe(expectedHash);
    });
  });

  describe('readQuestion', () => {
    it('should return single question and store hash', async () => {
      const t = getConvexTest();
      const asUser = t.withIdentity({ subject: 'user123' });

      await createUser(asUser, { workosUserId: 'user123' });
      const { chat, quiz } = await createFullQuizSetup(asUser, {
        userId: 'user123',
        quiz: { title: 'Test Quiz', purpose: 'Test purpose' },
      });
      if (!chat || !quiz) throw new Error('Setup failed');

      // Get draft to find a question ID
      const draft = await asUser.run(async ctx => {
        const d = await ctx.db
          .query('quizDrafts')
          .withIndex('by_quiz', q => q.eq('quizId', quiz._id))
          .unique();
        return d;
      });

      const firstQuestion = draft?.payload?.Q?.[0];
      if (!firstQuestion?.id) {
        throw new Error('No question found in draft');
      }

      const result = await asUser.run(ctx =>
        ctx.runMutation(internal.quizzes.editor.read_tools.readQuestion, {
          chatId: chat._id,
          quizId: quiz._id,
          questionId: firstQuestion.id,
        })
      );

      // Should return the question
      expect(result.question).toBeDefined();
      expect(result.question.id).toBe(firstQuestion.id);

      // Verify hash was stored in questionById registry
      const updatedChat = await asUser.run(ctx => ctx.db.get(chat._id));
      expect(updatedChat?.contextHashes?.questionById?.[firstQuestion.id]).toBe(result.hash);

      // Verify hash matches computed hash
      const expectedHash = await computeHash(JSON.stringify(result.question));
      expect(result.hash).toBe(expectedHash);
    });
  });

  describe('readWelcomeScreen', () => {
    it('should return welcome config and store hash', async () => {
      const t = getConvexTest();
      const asUser = t.withIdentity({ subject: 'user123' });

      await createUser(asUser, { workosUserId: 'user123' });
      const { chat, quiz } = await createFullQuizSetup(asUser, {
        userId: 'user123',
        quiz: { title: 'Test Quiz', purpose: 'Test purpose' },
      });
      if (!chat || !quiz) throw new Error('Setup failed');

      const result = await asUser.run(ctx =>
        ctx.runMutation(internal.quizzes.editor.read_tools.readWelcomeScreen, {
          chatId: chat._id,
          quizId: quiz._id,
        })
      );

      // Should return welcome config
      expect(result.welcome).toBeDefined();

      // Verify hash was stored
      const updatedChat = await asUser.run(ctx => ctx.db.get(chat._id));
      expect(updatedChat?.contextHashes?.welcomeScreen).toBe(result.hash);
    });
  });

  describe('readResults', () => {
    it('should return results config and store hash', async () => {
      const t = getConvexTest();
      const asUser = t.withIdentity({ subject: 'user123' });

      await createUser(asUser, { workosUserId: 'user123' });
      const { chat, quiz } = await createFullQuizSetup(asUser, {
        userId: 'user123',
        quiz: { title: 'Test Quiz', purpose: 'Test purpose' },
      });
      if (!chat || !quiz) throw new Error('Setup failed');

      const result = await asUser.run(ctx =>
        ctx.runMutation(internal.quizzes.editor.read_tools.readResults, {
          chatId: chat._id,
          quizId: quiz._id,
        })
      );

      // Should return results config
      expect(result.results).toBeDefined();

      // Verify hash was stored
      const updatedChat = await asUser.run(ctx => ctx.db.get(chat._id));
      expect(updatedChat?.contextHashes?.results).toBe(result.hash);
    });
  });

  describe('readTheme', () => {
    it('should return theme config and store hash', async () => {
      const t = getConvexTest();
      const asUser = t.withIdentity({ subject: 'user123' });

      await createUser(asUser, { workosUserId: 'user123' });
      const { chat, quiz } = await createFullQuizSetup(asUser, {
        userId: 'user123',
        quiz: { title: 'Test Quiz', purpose: 'Test purpose' },
      });
      if (!chat || !quiz) throw new Error('Setup failed');

      const result = await asUser.run(ctx =>
        ctx.runMutation(internal.quizzes.editor.read_tools.readTheme, {
          chatId: chat._id,
          quizId: quiz._id,
        })
      );

      // Should return theme config
      expect(result.theme).toBeDefined();

      // Verify hash was stored
      const updatedChat = await asUser.run(ctx => ctx.db.get(chat._id));
      expect(updatedChat?.contextHashes?.theme).toBe(result.hash);
    });
  });

  describe('readLeadConfig', () => {
    it('should return lead collection config and store hash', async () => {
      const t = getConvexTest();
      const asUser = t.withIdentity({ subject: 'user123' });

      await createUser(asUser, { workosUserId: 'user123' });
      const { chat, quiz } = await createFullQuizSetup(asUser, {
        userId: 'user123',
        quiz: { title: 'Test Quiz', purpose: 'Test purpose' },
      });
      if (!chat || !quiz) throw new Error('Setup failed');

      const result = await asUser.run(ctx =>
        ctx.runMutation(internal.quizzes.editor.read_tools.readLeadConfig, {
          chatId: chat._id,
          quizId: quiz._id,
        })
      );

      // Should return lead config
      expect(result.leadConfig).toBeDefined();

      // Verify hash was stored
      const updatedChat = await asUser.run(ctx => ctx.db.get(chat._id));
      expect(updatedChat?.contextHashes?.leadConfig).toBe(result.hash);
    });
  });

  describe('readEntireQuiz', () => {
    it('should return entire quiz payload and store hash', async () => {
      const t = getConvexTest();
      const asUser = t.withIdentity({ subject: 'user123' });

      await createUser(asUser, { workosUserId: 'user123' });
      const { chat, quiz } = await createFullQuizSetup(asUser, {
        userId: 'user123',
        quiz: { title: 'Test Quiz', purpose: 'Test purpose' },
      });
      if (!chat || !quiz) throw new Error('Setup failed');

      const result = await asUser.run(ctx =>
        ctx.runMutation(internal.quizzes.editor.read_tools.readEntireQuiz, {
          chatId: chat._id,
          quizId: quiz._id,
        })
      );

      // Should return entire payload
      expect(result.payload).toBeDefined();
      expect((result.payload as { Q?: unknown[] }).Q).toBeInstanceOf(Array);

      // Verify hash was stored
      const updatedChat = await asUser.run(ctx => ctx.db.get(chat._id));
      expect(updatedChat?.contextHashes?.entireQuiz).toBe(result.hash);
    });
  });
});
