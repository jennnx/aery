import {
  PrismaClient,
  QuizArchetype,
  QuizStatus,
  QuizSubtype,
} from '../src/generated/prisma/client.js';

const prisma = new PrismaClient();

const E2E_TEST_USERS = [
  {
    id: 'e2e-test-user-regular',
    workosId: 'test_workos_e2e_regular',
    email: 'test-user@example.com',
    firstName: 'Test',
    lastName: 'User',
  },
  {
    id: 'e2e-test-user-admin',
    workosId: 'test_workos_e2e_admin',
    email: 'test-admin@example.com',
    firstName: 'Test',
    lastName: 'Admin',
  },
  {
    id: 'e2e-test-user-secondary',
    workosId: 'test_workos_e2e_secondary',
    email: 'test-user2@example.com',
    firstName: 'Test',
    lastName: 'User2',
  },
];

async function main() {
  console.log('🌱 Starting database seeding...');

  // Seed E2E test users
  console.log('Creating E2E test users...');

  for (const testUser of E2E_TEST_USERS) {
    const user = await prisma.user.upsert({
      where: { id: testUser.id },
      update: {
        email: testUser.email,
        firstName: testUser.firstName,
        lastName: testUser.lastName,
      },
      create: testUser,
    });

    console.log(`  ✓ Created/Updated test user: ${user.email} (${user.id})`);
  }

  // Seed business profiles
  console.log('Creating business profiles...');

  const businessProfiles = [
    {
      id: 'bp-test-saas-company',
      userId: 'e2e-test-user-regular',
      name: "Test's Business Profile",
      websiteUrl: 'https://example-saas.com',
      category: 'Software',
      businessOverview:
        'We provide innovative SaaS solutions for businesses looking to streamline their operations and boost productivity.',
      idealCustomerProfile: [
        'B2B companies',
        'Tech startups',
        'Enterprise clients',
      ],
      productAndPricingSummary:
        'Our flagship product starts at $99/month with enterprise pricing available. Features include automation, analytics, and integrations.',
      brandVoiceTone:
        'Professional yet approachable, focusing on innovation and customer success.',
      isProfilingComplete: true,
      summary: {
        emoji: '💼',
        headline: 'Innovative SaaS Solutions Provider',
        description:
          'Helping businesses automate and scale with cutting-edge technology',
      },
    },
    {
      id: 'bp-test-ecommerce',
      userId: 'e2e-test-user-admin',
      name: 'Admin E-commerce Store',
      websiteUrl: 'https://example-store.com',
      category: 'E-commerce',
      businessOverview:
        'Premium online retailer specializing in sustainable fashion and lifestyle products.',
      idealCustomerProfile: [
        'Eco-conscious consumers',
        'Fashion enthusiasts',
        'Millennials and Gen Z',
      ],
      productAndPricingSummary:
        'Wide range of sustainable products from $20-$500. Free shipping on orders over $50.',
      brandVoiceTone: 'Friendly, sustainable, and fashion-forward.',
      isProfilingComplete: true,
      summary: {
        emoji: '🛍️',
        headline: 'Sustainable Fashion Leader',
        description: 'Your destination for eco-friendly style',
      },
    },
  ];

  for (const bp of businessProfiles) {
    const businessProfile = await prisma.businessProfile.upsert({
      where: { id: bp.id },
      update: bp,
      create: bp,
    });
    console.log(
      `  ✓ Created/Updated business profile: ${businessProfile.name}`
    );
  }

  // Seed quiz idea generations and quiz ideas
  console.log('Creating quiz idea generations and quiz ideas...');

  await prisma.quizIdeaGeneration.create({
    data: {
      id: 'gen-test-1',
      businessProfileId: 'bp-test-saas-company',
      userId: 'e2e-test-user-regular',
      campaignGoal: 'Qualify leads and understand their software needs',
      quizIdeas: {
        create: [
          {
            id: 'idea-test-1',
            title: 'Is Your Business Ready for Digital Transformation?',
            shortDescription:
              'Help prospects assess their digital maturity level',
            whatIsThis:
              "A comprehensive assessment that evaluates a company's current digital capabilities and readiness for transformation.",
            whyThisQuiz:
              'This quiz helps identify qualified leads who are actively looking to modernize their operations, while providing valuable insights into their specific needs.',
            archetype: QuizArchetype.DIAGNOSTIC_ASSESSMENT,
            subtype: QuizSubtype.READINESS_ASSESSMENT,
            recommendedScore: 85,
            businessProfileId: 'bp-test-saas-company',
            userId: 'e2e-test-user-regular',
          },
          {
            id: 'idea-test-2',
            title: 'Find Your Perfect Software Solution',
            shortDescription:
              'Match businesses with the right software package',
            whatIsThis:
              'An interactive tool that recommends the most suitable software solution based on company size, needs, and budget.',
            whyThisQuiz:
              'Streamlines the sales process by automatically matching prospects with appropriate product tiers and features.',
            archetype: QuizArchetype.RECOMMENDATION_SOLUTION,
            subtype: QuizSubtype.PRODUCT_RECOMMENDER,
            recommendedScore: 90,
            businessProfileId: 'bp-test-saas-company',
            userId: 'e2e-test-user-regular',
          },
        ],
      },
    },
  });
  console.log(`  ✓ Created quiz generation session with ${2} ideas`);

  await prisma.quizIdeaGeneration.create({
    data: {
      id: 'gen-test-2',
      businessProfileId: 'bp-test-ecommerce',
      userId: 'e2e-test-user-admin',
      quizIdeas: {
        create: [
          {
            id: 'idea-test-3',
            title: "What's Your Sustainable Style Personality?",
            shortDescription: 'Discover your eco-friendly fashion archetype',
            whatIsThis:
              'A fun personality quiz that matches customers with sustainable fashion styles that align with their values and preferences.',
            whyThisQuiz:
              'Engages customers while collecting preference data for personalized product recommendations and marketing.',
            archetype: QuizArchetype.PERSONALITY_ARCHETYPE,
            subtype: QuizSubtype.CLASSIC_WHAT_X_ARE_YOU,
            recommendedScore: 88,
            businessProfileId: 'bp-test-ecommerce',
            userId: 'e2e-test-user-admin',
          },
        ],
      },
    },
  });
  console.log(`  ✓ Created quiz generation session with ${1} idea`);

  // Create sample quizzes
  console.log('Creating sample quizzes...');

  const sampleQuestions = [
    {
      id: 'q1',
      type: 'multiple_choice',
      question:
        'How would you describe your current technology infrastructure?',
      options: [
        { id: 'opt1', text: 'Modern and cloud-based', score: 10 },
        { id: 'opt2', text: 'Mix of modern and legacy systems', score: 5 },
        { id: 'opt3', text: 'Mostly legacy systems', score: 0 },
      ],
    },
    {
      id: 'q2',
      type: 'multiple_choice',
      question: "What's your biggest business challenge right now?",
      options: [
        { id: 'opt1', text: 'Scaling operations efficiently', score: 10 },
        { id: 'opt2', text: 'Managing data and insights', score: 5 },
        { id: 'opt3', text: 'Basic process automation', score: 0 },
      ],
    },
    {
      id: 'q3',
      type: 'multiple_choice',
      question: "What's your budget for software solutions?",
      options: [
        { id: 'opt1', text: '$10,000+ per month', score: 10 },
        { id: 'opt2', text: '$1,000-$10,000 per month', score: 5 },
        { id: 'opt3', text: 'Less than $1,000 per month', score: 0 },
      ],
    },
  ];

  const quiz1 = await prisma.quiz.create({
    data: {
      id: 'quiz-test-1',
      title: 'Is Your Business Ready for Digital Transformation?',
      slug: 'digital-transformation-readiness',
      status: QuizStatus.PUBLISHED,
      questions: sampleQuestions,
      businessProfileId: 'bp-test-saas-company',
      userId: 'e2e-test-user-regular',
      quizIdeaId: 'idea-test-1',
    },
  });
  console.log(`  ✓ Created quiz: ${quiz1.title}`);

  const quiz2 = await prisma.quiz.create({
    data: {
      id: 'quiz-test-2',
      title: 'Find Your Perfect Software Solution',
      slug: 'software-solution-finder',
      status: QuizStatus.DRAFT,
      questions: [],
      businessProfileId: 'bp-test-saas-company',
      userId: 'e2e-test-user-regular',
      quizIdeaId: 'idea-test-2',
    },
  });
  console.log(`  ✓ Created quiz: ${quiz2.title}`);

  console.log('✅ Seeding completed successfully!');
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async e => {
    console.error('❌ Seeding failed:', e);
    await prisma.$disconnect();
    process.exit(1);
  });
