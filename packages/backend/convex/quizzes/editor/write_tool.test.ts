import { describe, expect, it } from 'vitest';
import { internal } from '../../_generated/api';
import { getConvexTest } from '../../test.setup';
import { createFullQuizSetup, createUser } from '../../test_fixtures';

describe('proposeQuizEdit', () => {
  describe('freshness validation', () => {
    it('should reject edit when questions hash is stale', async () => {
      const t = getConvexTest();
      const asUser = t.withIdentity({ subject: 'user123' });

      await createUser(asUser, { workosUserId: 'user123' });
      const { chat, quiz } = await createFullQuizSetup(asUser, {
        userId: 'user123',
        quiz: { title: 'Test Quiz', purpose: 'Test purpose' },
      });
      if (!chat || !quiz) throw new Error('Setup failed');

      // Read questions to get hash
      const _readResult = await asUser.run(ctx =>
        ctx.runMutation(internal.quizzes.editor.read_tools.readQuestions, {
          chatId: chat._id,
          quizId: quiz._id,
        })
      );

      // Try to edit with wrong hash
      const result = await asUser.run(ctx =>
        ctx.runMutation(internal.quizzes.editor.write_tool.proposeQuizEdit, {
          chatId: chat._id,
          quizId: quiz._id,
          proposal: {
            Q: [{ id: 'q1', prompt: 'Updated prompt' }],
          },
          freshnessHashes: {
            questions: 'wrong_hash',
          },
        })
      );

      expect(result.ok).toBe(false);
      if (!result.ok && result.error) {
        expect(result.error.toLowerCase()).toContain('stale');
      }
    });

    it('should accept edit when hash matches', async () => {
      const t = getConvexTest();
      const asUser = t.withIdentity({ subject: 'user123' });

      await createUser(asUser, { workosUserId: 'user123' });
      const { chat, quiz } = await createFullQuizSetup(asUser, {
        userId: 'user123',
        quiz: { title: 'Test Quiz', purpose: 'Test purpose' },
      });
      if (!chat || !quiz) throw new Error('Setup failed');

      // Read questions to get current hash
      const readResult = await asUser.run(ctx =>
        ctx.runMutation(internal.quizzes.editor.read_tools.readQuestions, {
          chatId: chat._id,
          quizId: quiz._id,
        })
      );

      // Edit with correct hash
      const firstQuestionId = readResult.questions[0]?.id;
      if (!firstQuestionId) throw new Error('No questions found');

      const result = await asUser.run(ctx =>
        ctx.runMutation(internal.quizzes.editor.write_tool.proposeQuizEdit, {
          chatId: chat._id,
          quizId: quiz._id,
          proposal: {
            Q: [{ id: firstQuestionId, prompt: 'Updated prompt' }],
          },
          freshnessHashes: {
            questions: readResult.hash,
          },
        })
      );

      expect(result.ok).toBe(true);
    });
  });

  describe('operation classification', () => {
    it('should classify delete operations', async () => {
      const t = getConvexTest();
      const asUser = t.withIdentity({ subject: 'user123' });

      await createUser(asUser, { workosUserId: 'user123' });
      const { chat, quiz } = await createFullQuizSetup(asUser, {
        userId: 'user123',
        quiz: { title: 'Test Quiz', purpose: 'Test purpose' },
      });
      if (!chat || !quiz) throw new Error('Setup failed');

      const readResult = await asUser.run(ctx =>
        ctx.runMutation(internal.quizzes.editor.read_tools.readQuestions, {
          chatId: chat._id,
          quizId: quiz._id,
        })
      );

      const firstQuestionId = readResult.questions[0]?.id;
      if (!firstQuestionId) throw new Error('No questions found');

      const result = await asUser.run(ctx =>
        ctx.runMutation(internal.quizzes.editor.write_tool.proposeQuizEdit, {
          chatId: chat._id,
          quizId: quiz._id,
          proposal: {
            Q: [{ id: firstQuestionId, _delete: true }],
          },
          freshnessHashes: {
            questions: readResult.hash,
          },
        })
      );

      expect(result.ok).toBe(true);

      // Verify question was deleted
      const updatedRead = await asUser.run(ctx =>
        ctx.runMutation(internal.quizzes.editor.read_tools.readQuestions, {
          chatId: chat._id,
          quizId: quiz._id,
        })
      );

      expect(updatedRead.questions.length).toBe(readResult.questions.length - 1);
      expect(
        updatedRead.questions.find((q: { id: string }) => q.id === firstQuestionId)
      ).toBeUndefined();
    });

    it('should classify update operations', async () => {
      const t = getConvexTest();
      const asUser = t.withIdentity({ subject: 'user123' });

      await createUser(asUser, { workosUserId: 'user123' });
      const { chat, quiz } = await createFullQuizSetup(asUser, {
        userId: 'user123',
        quiz: { title: 'Test Quiz', purpose: 'Test purpose' },
      });
      if (!chat || !quiz) throw new Error('Setup failed');

      const readResult = await asUser.run(ctx =>
        ctx.runMutation(internal.quizzes.editor.read_tools.readQuestions, {
          chatId: chat._id,
          quizId: quiz._id,
        })
      );

      const firstQuestion = readResult.questions[0];
      if (!firstQuestion) throw new Error('No questions found');

      const result = await asUser.run(ctx =>
        ctx.runMutation(internal.quizzes.editor.write_tool.proposeQuizEdit, {
          chatId: chat._id,
          quizId: quiz._id,
          proposal: {
            Q: [{ id: firstQuestion.id, prompt: 'Updated prompt text' }],
          },
          freshnessHashes: {
            questions: readResult.hash,
          },
        })
      );

      expect(result.ok).toBe(true);

      // Verify question was updated
      const updatedRead = await asUser.run(ctx =>
        ctx.runMutation(internal.quizzes.editor.read_tools.readQuestions, {
          chatId: chat._id,
          quizId: quiz._id,
        })
      );

      const updatedQuestion = updatedRead.questions.find(
        (q: { id: string }) => q.id === firstQuestion.id
      );
      expect(updatedQuestion?.prompt).toBe('Updated prompt text');
      // Verify other fields preserved
      expect(updatedQuestion?.type).toBe(firstQuestion.type);
    });

    it('should classify insert operations', async () => {
      const t = getConvexTest();
      const asUser = t.withIdentity({ subject: 'user123' });

      await createUser(asUser, { workosUserId: 'user123' });
      const { chat, quiz } = await createFullQuizSetup(asUser, {
        userId: 'user123',
        quiz: { title: 'Test Quiz', purpose: 'Test purpose' },
      });
      if (!chat || !quiz) throw new Error('Setup failed');

      const readResult = await asUser.run(ctx =>
        ctx.runMutation(internal.quizzes.editor.read_tools.readQuestions, {
          chatId: chat._id,
          quizId: quiz._id,
        })
      );

      const result = await asUser.run(ctx =>
        ctx.runMutation(internal.quizzes.editor.write_tool.proposeQuizEdit, {
          chatId: chat._id,
          quizId: quiz._id,
          proposal: {
            Q: [
              {
                id: 'q_new_test',
                _insertAfter: 'end',
                type: 'text',
                prompt: 'New question',
                required: true,
              },
            ],
          },
          freshnessHashes: {
            questions: readResult.hash,
          },
        })
      );

      expect(result.ok).toBe(true);

      // Verify question was inserted
      const updatedRead = await asUser.run(ctx =>
        ctx.runMutation(internal.quizzes.editor.read_tools.readQuestions, {
          chatId: chat._id,
          quizId: quiz._id,
        })
      );

      expect(updatedRead.questions.length).toBe(readResult.questions.length + 1);
      const newQuestion = updatedRead.questions[updatedRead.questions.length - 1];
      expect(newQuestion?.prompt).toBe('New question');
      expect(newQuestion?.type).toBe('text');
      // Verify ID was replaced with real ID (not placeholder)
      expect(newQuestion?.id).not.toBe('q_new_test');
    });

    it('should classify reorder operations', async () => {
      const t = getConvexTest();
      const asUser = t.withIdentity({ subject: 'user123' });

      await createUser(asUser, { workosUserId: 'user123' });
      const { chat, quiz } = await createFullQuizSetup(asUser, {
        userId: 'user123',
        quiz: { title: 'Test Quiz', purpose: 'Test purpose' },
        draft: {
          payload: {
            Q: [
              { id: 'q1', type: 'single', prompt: 'Question 1', required: true },
              { id: 'q2', type: 'text', prompt: 'Question 2', required: true },
            ],
          },
        },
      });
      if (!chat || !quiz) throw new Error('Setup failed');

      const readResult = await asUser.run(ctx =>
        ctx.runMutation(internal.quizzes.editor.read_tools.readQuestions, {
          chatId: chat._id,
          quizId: quiz._id,
        })
      );

      if (readResult.questions.length < 2) {
        throw new Error('Need at least 2 questions for reorder test');
      }

      const firstQuestionId = readResult.questions[0]?.id;
      const secondQuestionId = readResult.questions[1]?.id;
      if (!firstQuestionId || !secondQuestionId) throw new Error('Questions not found');

      // Move first question to position 1 (after current second question)
      const result = await asUser.run(ctx =>
        ctx.runMutation(internal.quizzes.editor.write_tool.proposeQuizEdit, {
          chatId: chat._id,
          quizId: quiz._id,
          proposal: {
            Q: [{ id: firstQuestionId, _newIndex: 1 }],
          },
          freshnessHashes: {
            questions: readResult.hash,
          },
        })
      );

      expect(result.ok).toBe(true);

      // Verify order changed
      const updatedRead = await asUser.run(ctx =>
        ctx.runMutation(internal.quizzes.editor.read_tools.readQuestions, {
          chatId: chat._id,
          quizId: quiz._id,
        })
      );

      expect(updatedRead.questions[0]?.id).toBe(secondQuestionId);
      expect(updatedRead.questions[1]?.id).toBe(firstQuestionId);
    });
  });

  describe('DURI processing order', () => {
    it('should process operations in Delete, Update, Reorder, Insert order', async () => {
      const t = getConvexTest();
      const asUser = t.withIdentity({ subject: 'user123' });

      await createUser(asUser, { workosUserId: 'user123' });
      const { chat, quiz } = await createFullQuizSetup(asUser, {
        userId: 'user123',
        quiz: { title: 'Test Quiz', purpose: 'Test purpose' },
        draft: {
          payload: {
            Q: [
              { id: 'q1', type: 'single', prompt: 'Question 1', required: true },
              { id: 'q2', type: 'text', prompt: 'Question 2', required: true },
            ],
          },
        },
      });
      if (!chat || !quiz) throw new Error('Setup failed');

      const readResult = await asUser.run(ctx =>
        ctx.runMutation(internal.quizzes.editor.read_tools.readQuestions, {
          chatId: chat._id,
          quizId: quiz._id,
        })
      );

      // Needs at least 2 questions
      if (readResult.questions.length < 2) {
        throw new Error('Need at least 2 questions');
      }

      const q1 = readResult.questions[0]?.id;
      const q2 = readResult.questions[1]?.id;
      if (!q1 || !q2) throw new Error('Questions not found');

      // Submit mixed operations (intentionally out of DURI order)
      const result = await asUser.run(ctx =>
        ctx.runMutation(internal.quizzes.editor.write_tool.proposeQuizEdit, {
          chatId: chat._id,
          quizId: quiz._id,
          proposal: {
            Q: [
              // Insert first in array
              { id: 'q_new', _insertAfter: 'end', type: 'text', prompt: 'New', required: true },
              // Update second
              { id: q2, prompt: 'Updated Q2' },
              // Delete third
              { id: q1, _delete: true },
            ],
          },
          freshnessHashes: {
            questions: readResult.hash,
          },
        })
      );

      expect(result.ok).toBe(true);

      // Verify final state reflects DURI order
      const updatedRead = await asUser.run(ctx =>
        ctx.runMutation(internal.quizzes.editor.read_tools.readQuestions, {
          chatId: chat._id,
          quizId: quiz._id,
        })
      );

      // q1 should be deleted
      expect(updatedRead.questions.find((q: { id: string }) => q.id === q1)).toBeUndefined();
      // q2 should be updated
      const q2Updated = updatedRead.questions.find((q: { id: string }) => q.id === q2);
      expect(q2Updated?.prompt).toBe('Updated Q2');
      // New question should be inserted at end
      expect(updatedRead.questions[updatedRead.questions.length - 1]?.prompt).toBe('New');
    });
  });
});
