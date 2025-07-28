import {
  CaptureWhen,
  DeliveryMethod,
  type Quiz,
  QuizStatus,
  ResultType,
} from '$/generated/prisma/client';
import { faker } from '@faker-js/faker';
import { createId } from '@paralleldrive/cuid2';
import { Factory } from 'fishery';
import { buildBusinessProfile } from './business-profile.factory';
import { buildQuizIdea } from './quiz-idea.factory';
import { createTestUser } from './user.factory';

/**
 * Generate realistic quiz questions data
 */
function generateQuizQuestions(count = 5) {
  return Array.from({ length: count }, (_, index) => ({
    id: `q${index + 1}`,
    type: faker.helpers.arrayElement([
      'multiple_choice',
      'single_choice',
      'text',
      'scale',
    ]),
    question: faker.lorem.sentence({ min: 5, max: 10 }).replace(/\.$/, '?'),
    required: faker.datatype.boolean(),
    ...(faker.datatype.boolean() && {
      options: Array.from(
        { length: faker.number.int({ min: 2, max: 5 }) },
        (_, optIndex) => ({
          id: faker.string.alphanumeric(8),
          text: faker.lorem.sentence({ min: 2, max: 5 }),
          value: optIndex,
        })
      ),
    }),
  }));
}

/**
 * Quiz factory using Fishery
 */
const quizFactory = Factory.define<Quiz>(({ associations }) => {
  const title = faker.company.catchPhrase();
  const slug = `${faker.helpers.slugify(title).toLowerCase()}-${faker.string.alphanumeric(6).toLowerCase()}`;

  return {
    id: createId(),
    title,
    slug,
    status: faker.helpers.arrayElement(Object.values(QuizStatus)),
    questions: generateQuizQuestions(faker.number.int({ min: 3, max: 8 })),
    resultType: faker.helpers.arrayElement(Object.values(ResultType)),
    deliveryMethod: faker.helpers.arrayElement(Object.values(DeliveryMethod)),
    captureFields: ['EMAIL'], // Default as per Prisma schema
    captureRequired: ['EMAIL'], // Default as per Prisma schema
    captureWhen: faker.helpers.arrayElement(Object.values(CaptureWhen)),
    campaignObjective: faker.lorem.paragraph({ min: 1, max: 3 }),
    quizObjective: faker.lorem.paragraph({ min: 1, max: 3 }),
    targetAudience: faker.lorem.paragraph({ min: 1, max: 2 }),
    createdAt: new Date(),
    updatedAt: new Date(),
    businessProfileId:
      associations.businessProfileId || faker.string.alphanumeric(25),
    userId: associations.userId || faker.string.alphanumeric(25),
    quizIdeaId: associations.quizIdeaId || null,
  };
});

/**
 * Build a quiz in-memory (no database persistence)
 * @param overrides - Partial properties to override defaults
 * @returns A complete Quiz object
 */
export function buildQuiz(overrides?: Partial<Quiz>): Quiz {
  return quizFactory.build(overrides);
}

/**
 * Build a complete quiz bundle with all dependencies
 * This is the main convenience function for tests
 */
export function buildQuizBundle(options?: {
  includeQuizIdea?: boolean;
  overrides?: {
    user?: Parameters<typeof createTestUser>[0];
    businessProfile?: Parameters<typeof buildBusinessProfile>[0];
    quizIdea?: Parameters<typeof buildQuizIdea>[0];
    quiz?: Partial<Quiz>;
  };
}) {
  const { includeQuizIdea = true, overrides = {} } = options || {};

  // Create shared entities
  const user = createTestUser(overrides.user);
  const businessProfile = buildBusinessProfile({
    userId: user.id,
    ...overrides.businessProfile,
  });

  // Optionally create quiz idea
  const quizIdea = includeQuizIdea
    ? buildQuizIdea({
        businessProfileId: businessProfile.id,
        userId: user.id,
        ...overrides.quizIdea,
      })
    : null;

  // Create quiz
  const quiz = buildQuiz({
    businessProfileId: businessProfile.id,
    userId: user.id,
    quizIdeaId: quizIdea?.id || null,
    ...overrides.quiz,
  });

  return {
    user,
    businessProfile,
    ...(quizIdea && { quizIdea }),
    quiz,
  };
}

/**
 * Build multiple quizzes with the same user and business profile
 * Useful for testing list views and filtering
 */
export function buildQuizzes(
  count: number,
  options?: {
    user?: Parameters<typeof createTestUser>[0];
    businessProfile?: Parameters<typeof buildBusinessProfile>[0];
    quizOverrides?: Partial<Quiz>;
  }
): {
  user: ReturnType<typeof createTestUser>;
  businessProfile: ReturnType<typeof buildBusinessProfile>;
  quizzes: Quiz[];
} {
  const {
    user: userOverrides,
    businessProfile: profileOverrides,
    quizOverrides,
  } = options || {};

  // Create shared entities
  const user = createTestUser(userOverrides);
  const businessProfile = buildBusinessProfile({
    userId: user.id,
    ...profileOverrides,
  });

  // Create multiple quizzes
  const quizzes = Array.from({ length: count }, () =>
    buildQuiz({
      businessProfileId: businessProfile.id,
      userId: user.id,
      ...quizOverrides,
    })
  );

  return {
    user,
    businessProfile,
    quizzes,
  };
}

/**
 * Create specialized quiz variants for common test scenarios
 */
export const QuizVariants = {
  draft: (overrides?: Partial<Quiz>) =>
    buildQuiz({
      status: QuizStatus.DRAFT,
      ...overrides,
    }),

  published: (overrides?: Partial<Quiz>) =>
    buildQuiz({
      status: QuizStatus.PUBLISHED,
      slug: faker.helpers.slugify(faker.company.catchPhrase()).toLowerCase(),
      ...overrides,
    }),

  archived: (overrides?: Partial<Quiz>) =>
    buildQuiz({
      status: QuizStatus.ARCHIVED,
      ...overrides,
    }),

  withEmailGate: (overrides?: Partial<Quiz>) =>
    buildQuiz({
      deliveryMethod: DeliveryMethod.EMAIL_GATE,
      captureWhen: CaptureWhen.BEFORE_RESULTS,
      ...overrides,
    }),

  withDynamicResults: (overrides?: Partial<Quiz>) =>
    buildQuiz({
      resultType: ResultType.DYNAMIC,
      ...overrides,
    }),

  minimal: (overrides?: Partial<Quiz>) =>
    buildQuiz({
      questions: generateQuizQuestions(1),
      ...overrides,
    }),

  withSettings: (overrides?: Partial<Quiz>) =>
    buildQuiz({
      campaignObjective: faker.lorem.sentence({ min: 5, max: 10 }),
      quizObjective: faker.lorem.sentence({ min: 5, max: 10 }),
      targetAudience: faker.lorem.sentence({ min: 3, max: 7 }),
      ...overrides,
    }),

  withEmptySettings: (overrides?: Partial<Quiz>) =>
    buildQuiz({
      campaignObjective: '',
      quizObjective: '',
      targetAudience: '',
      ...overrides,
    }),

  withPartialSettings: (overrides?: Partial<Quiz>) =>
    buildQuiz({
      campaignObjective: faker.lorem.sentence({ min: 5, max: 10 }),
      quizObjective: '',
      targetAudience: faker.lorem.sentence({ min: 3, max: 7 }),
      ...overrides,
    }),
};

/**
 * @deprecated Use buildQuiz instead - database persistence removed
 */
export async function createQuiz(overrides: Partial<Quiz> = {}): Promise<Quiz> {
  // For backward compatibility
  return Promise.resolve(buildQuiz(overrides));
}
