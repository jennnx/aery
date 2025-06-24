import { prisma } from '$/core/prisma';
import {
  QuizArchetype,
  type QuizIdea,
  QuizSubtype,
} from '$/generated/prisma/client';
import { createBusinessProfile } from './business-profile.factory';

export const createQuizIdea = async (
  data: Partial<QuizIdea> = {}
): Promise<QuizIdea> => {
  const businessProfile =
    data.businessProfileId ?? (await createBusinessProfile()).id;

  return prisma.quizIdea.create({
    data: {
      title: 'Test Quiz Idea',
      archetype: QuizArchetype.DIAGNOSTIC_ASSESSMENT,
      subtype: QuizSubtype.KNOWLEDGE_TEST,
      businessProfileId: businessProfile,
      userId: '00000000-0000-0000-0000-000000000000',
      ...data,
    },
  });
};
