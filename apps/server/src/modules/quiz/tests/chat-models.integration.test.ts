import { prisma } from '$/core/services/prisma'; // Real Prisma client for integration testing
import { afterAll, describe, expect, it } from 'vitest';

import { buildQuizChatBundle } from '$/../test/factories/quiz-chat.factory'; // New factory for chat bundle
import type { InputJsonValue } from '$/generated/prisma/internal/prismaNamespace';

describe('QuizChat Model Relations (Integration)', () => {
  let userId: string | undefined;

  afterAll(async () => {
    if (userId) {
      await prisma.user.delete({ where: { id: userId } });
    }
  });

  it('should create multiple chats per quiz with messages and cascade delete', async () => {
    const bundle = buildQuizChatBundle({
      chatCount: 2,
      messagesPerChat: 1,
      overrides: {
        quiz: { title: 'Test Quiz' },
        includeQuizIdea: false,
      },
    });

    // * Our current factories are hard to use when dealing with actual Prisma models.
    // In the future, we may need to have a `create` function rather than `build` so we can
    // automatically exclude auto-generated fields.
    const createdUser = await prisma.user.create({
      data: {
        // Exclude auto-generated fields from user
        workosId: bundle.user.workosId,
        firstName: bundle.user.firstName,
        lastName: bundle.user.lastName,
        email: bundle.user.email,
        profilePictureUrl: bundle.user.profilePictureUrl,
        businessProfiles: {
          create: {
            // Exclude fields that should be auto-generated or set by the relation
            name: bundle.businessProfile.name,
            logoUrl: bundle.businessProfile.logoUrl,
            websiteUrl: bundle.businessProfile.websiteUrl,
            category: bundle.businessProfile.category,
            businessOverview: bundle.businessProfile.businessOverview,
            idealCustomerProfile: bundle.businessProfile.idealCustomerProfile,
            productAndPricingSummary:
              bundle.businessProfile.productAndPricingSummary,
            brandVoiceTone: bundle.businessProfile.brandVoiceTone,
            summary: bundle.businessProfile.summary as InputJsonValue,
            isProfilingComplete: bundle.businessProfile.isProfilingComplete,
            isDeleted: bundle.businessProfile.isDeleted,
          },
        },
      },
      include: {
        businessProfiles: true,
      },
    });

    userId = createdUser.id;

    const createdBusinessProfile = createdUser.businessProfiles[0];
    const createdQuiz = await prisma.quiz.create({
      data: {
        // Exclude auto-generated fields from quiz
        title: bundle.quiz.title,
        campaignObjective: bundle.quiz.campaignObjective,
        quizObjective: bundle.quiz.quizObjective,
        targetAudience: bundle.quiz.targetAudience,
        slug: bundle.quiz.slug,
        status: bundle.quiz.status,
        questions: bundle.quiz.questions as InputJsonValue,
        resultType: bundle.quiz.resultType,
        deliveryMethod: bundle.quiz.deliveryMethod,
        captureFields: bundle.quiz.captureFields,
        captureRequired: bundle.quiz.captureRequired,
        captureWhen: bundle.quiz.captureWhen,
        userId: createdUser.id,
        businessProfileId: createdBusinessProfile.id,
        quizIdeaId: bundle.quiz.quizIdeaId,
      },
    });

    // Persist chats (update quizId to persisted one)
    const createdChats = await Promise.all(
      bundle.quizChats.map(chat =>
        prisma.quizChat.create({
          data: { ...chat, quizId: createdQuiz.id },
        })
      )
    );

    // Persist messages (link to persisted chats)
    await Promise.all(
      bundle.messagesByChat.flatMap((chatMessages, chatIndex) =>
        chatMessages.map(msg =>
          prisma.chatMessage.create({
            data: {
              id: msg.id,
              role: msg.role,
              parts: msg.parts as InputJsonValue,
              quizChatId: createdChats[chatIndex].id,
              createdAt: msg.createdAt,
            },
          })
        )
      )
    );

    // Fetch and verify relations
    const fetched = await prisma.quiz.findUnique({
      where: { id: createdQuiz.id },
      include: { quizChat: { include: { messages: true } } },
    });
    expect(fetched?.quizChat).toHaveLength(2);
    expect(fetched?.quizChat[0].messages).toHaveLength(1);
    expect(fetched?.quizChat[1].messages).toHaveLength(1);

    // Test cascade: Delete quiz explicitly (verifies chat/message cleanup)
    await prisma.quiz.delete({ where: { id: createdQuiz.id } });
    const remainingChats = await prisma.quizChat.count({
      where: { quizId: createdQuiz.id },
    });
    const remainingMessages = await prisma.chatMessage.count({
      where: { quizChatId: { in: createdChats.map(c => c.id) } },
    });
    expect(remainingChats).toBe(0);
    expect(remainingMessages).toBe(0);
  });
});
