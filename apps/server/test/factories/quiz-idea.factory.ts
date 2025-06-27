import { prisma } from '$/core/services/prisma';
import {
  QuizArchetype,
  type QuizIdea,
  QuizSubtype,
} from '$/generated/prisma/client';
import { createBusinessProfile } from './business-profile.factory';

// Helper to create a quiz idea generation if needed
const createQuizIdeaGeneration = async (
  businessProfileId: string,
  userId: string
) => {
  return prisma.quizIdeaGeneration.create({
    data: {
      businessProfileId,
      userId,
      campaignGoal: 'Test campaign goal',
    },
  });
};

export const createQuizIdea = async (
  data: Partial<QuizIdea> = {}
): Promise<QuizIdea> => {
  const businessProfileId =
    data.businessProfileId ?? (await createBusinessProfile()).id;
  const userId = data.userId ?? '00000000-0000-0000-0000-000000000000';

  // Create generation if not provided
  const generation = data.generationId
    ? null
    : await createQuizIdeaGeneration(businessProfileId, userId);

  return prisma.quizIdea.create({
    data: {
      title: 'Test Quiz Idea',
      shortDescription: 'A test quiz description',
      whatIsThis: 'This is a test quiz for automated testing purposes',
      whyThisQuiz: 'This quiz helps validate our testing framework',
      archetype: QuizArchetype.DIAGNOSTIC_ASSESSMENT,
      subtype: QuizSubtype.KNOWLEDGE_TEST,
      businessProfileId,
      userId,
      generationId: data.generationId ?? generation!.id,
      ...data,
    },
  });
};
