import {
  QuizArchetype,
  type QuizIdea,
  type QuizIdeaGeneration,
  QuizSubtype,
  QuizType,
} from '$/generated/prisma/client';
import { faker } from '@faker-js/faker';
import { Factory } from 'fishery';
import { buildBusinessProfile } from './business-profile.factory';
import { createTestUser } from './user.factory';

/**
 * Quiz idea generation factory
 */
const quizIdeaGenerationFactory = Factory.define<QuizIdeaGeneration>(() => ({
  id: faker.string.alphanumeric(25),
  campaignGoal: faker.lorem.sentence(),
  generatedAt: new Date(),
  businessProfileId: faker.string.alphanumeric(25),
  userId: faker.string.alphanumeric(25),
}));

/**
 * Quiz idea factory
 */
const quizIdeaFactory = Factory.define<QuizIdea>(({ associations }) => {
  // Generate a valid archetype/subtype combination
  const archetype = faker.helpers.arrayElement(Object.values(QuizArchetype));
  let subtype: QuizSubtype;

  // Pick a subtype that matches the archetype
  switch (archetype) {
    case QuizArchetype.DIAGNOSTIC_ASSESSMENT:
      subtype = faker.helpers.arrayElement([
        QuizSubtype.KNOWLEDGE_TEST,
        QuizSubtype.READINESS_ASSESSMENT,
        QuizSubtype.HEALTH_WELLNESS_DIAGNOSTIC,
        QuizSubtype.BUSINESS_PERFORMANCE_AUDIT,
        QuizSubtype.COMPETITIVE_BENCHMARK,
        QuizSubtype.CALCULATOR_FORECASTER,
      ]);
      break;
    case QuizArchetype.RECOMMENDATION_SOLUTION:
      subtype = faker.helpers.arrayElement([
        QuizSubtype.PRODUCT_RECOMMENDER,
        QuizSubtype.STYLE_SHADE_FINDER,
        QuizSubtype.GIFT_FINDER,
        QuizSubtype.PLAN_SERVICE_MATCHER,
        QuizSubtype.SOLUTION_BUILDER,
      ]);
      break;
    case QuizArchetype.PERSONALITY_ARCHETYPE:
      subtype = faker.helpers.arrayElement([
        QuizSubtype.CLASSIC_WHAT_X_ARE_YOU,
        QuizSubtype.VALUES_PHILOSOPHY_ALIGNER,
        QuizSubtype.CREATIVE_ABSTRACT_ARCHETYPE,
      ]);
      break;
  }

  return {
    id: faker.string.alphanumeric(25),
    title: faker.lorem.sentence(),
    shortDescription: faker.lorem.paragraph({ min: 1, max: 2 }),
    whatIsThis: faker.lorem.paragraph(),
    whyThisQuiz: faker.lorem.paragraph(),
    archetype,
    subtype,
    quizType: QuizType.STATIC,
    recommendedScore: faker.number.float({ min: 0.7, max: 0.95 }),
    isArchived: false,
    createdAt: new Date(),
    updatedAt: new Date(),
    businessProfileId:
      associations.businessProfileId || faker.string.alphanumeric(25),
    userId: associations.userId || faker.string.alphanumeric(25),
    generationId: associations.generationId || faker.string.alphanumeric(25),
  };
});

/**
 * Build a quiz idea generation in-memory
 */
export function buildQuizIdeaGeneration(
  overrides?: Partial<QuizIdeaGeneration>
): QuizIdeaGeneration {
  return quizIdeaGenerationFactory.build(overrides);
}

/**
 * Build a quiz idea in-memory
 */
export function buildQuizIdea(overrides?: Partial<QuizIdea>): QuizIdea {
  return quizIdeaFactory.build(overrides);
}

/**
 * Build a complete quiz idea bundle with all dependencies
 * This is the main convenience function for tests
 */
export function buildQuizIdeaBundle(options?: {
  quizIdeaCount?: number;
  archetype?: QuizArchetype;
  overrides?: {
    user?: Parameters<typeof createTestUser>[0];
    businessProfile?: Parameters<typeof buildBusinessProfile>[0];
    generation?: Partial<QuizIdeaGeneration>;
    quizIdeas?: Partial<QuizIdea>;
  };
}) {
  const { quizIdeaCount = 3, archetype, overrides = {} } = options || {};

  // Create shared entities
  const user = createTestUser(overrides.user);
  const businessProfile = buildBusinessProfile({
    userId: user.id,
    ...overrides.businessProfile,
  });
  const generation = buildQuizIdeaGeneration({
    businessProfileId: businessProfile.id,
    userId: user.id,
    ...overrides.generation,
  });

  // Create quiz ideas
  const quizIdeas = Array.from({ length: quizIdeaCount }, () =>
    buildQuizIdea({
      businessProfileId: businessProfile.id,
      userId: user.id,
      generationId: generation.id,
      ...(archetype ? { archetype } : {}),
      ...overrides.quizIdeas,
    })
  );

  return {
    user,
    businessProfile,
    generation,
    quizIdeas,
  };
}

/**
 * @deprecated Use buildQuizIdea instead - database persistence removed
 */
export const createQuizIdea = async (
  data: Partial<QuizIdea> = {}
): Promise<QuizIdea> => {
  // For backward compatibility
  return Promise.resolve(buildQuizIdea(data));
};
