import { internalMutation } from './_generated/server';
import { v } from 'convex/values';
import { faker } from '@faker-js/faker';
import type { Id } from './_generated/dataModel';
import type { QuizDraftPayload } from '@aery/types';

/**
 * Seed mock data for testing the Dashboard.
 * Creates ~150 leads over the past 30 days with realistic data.
 *
 * Usage: Call this from the Convex dashboard or via the CLI:
 *   npx convex run seed:seedMockData '{"userId": "user_xxx"}'
 */
export const seedMockData = internalMutation({
  args: {
    userId: v.string(),
    numLeads: v.optional(v.number()),
  },
  returns: v.object({
    businessProfileId: v.id('businessProfiles'),
    quizIds: v.array(v.id('quizzes')),
    submissionIds: v.array(v.id('submissions')),
    leadIds: v.array(v.id('leads')),
  }),
  handler: async (ctx, args) => {
    const numLeads = args.numLeads ?? 150;
    const userId = args.userId;

    // Get the user's Convex document
    const userDoc = await ctx.db
      .query('users')
      .withIndex('by_workos_user_id', q => q.eq('workosUserId', userId))
      .unique();

    if (!userDoc) {
      throw new Error(`User not found for userId: ${userId}`);
    }

    // Create or get business profile
    const existingProfile = await ctx.db
      .query('businessProfiles')
      .withIndex('by_user_id', q => q.eq('userId', userId))
      .filter(q => q.eq(q.field('isDeleted'), false))
      .first();

    let businessProfileId: Id<'businessProfiles'>;
    if (existingProfile) {
      businessProfileId = existingProfile._id;
    } else {
      businessProfileId = await ctx.db.insert('businessProfiles', {
        userId,
        name: faker.company.name(),
        websiteUrl: faker.internet.url(),
        isDeleted: false,
        research: faker.lorem.paragraphs(3),
        summary: faker.company.catchPhrase(),
      });
    }

    // Set this business profile as active for the user if not already set
    if (userDoc.activeBusinessProfileId !== businessProfileId) {
      await ctx.db.patch(userDoc._id, {
        activeBusinessProfileId: businessProfileId,
      });
    }

    // Create 2-3 quizzes with published releases
    const numQuizzes = faker.number.int({ min: 2, max: 3 });
    const quizIds: Array<Id<'quizzes'>> = [];
    const releaseIds: Array<Id<'quizReleases'>> = [];

    for (let i = 0; i < numQuizzes; i++) {
      const quizTitle = faker.helpers.arrayElement([
        'Find Your Perfect Product',
        "What's Your Marketing Style?",
        'Discover Your Ideal Solution',
        'Which Plan is Right for You?',
        'Personalized Recommendation Quiz',
      ]);

      const slug = `${faker.helpers.slugify(quizTitle.toLowerCase())}-${faker.string.alphanumeric(6)}`;

      // Create quiz
      const quizId = await ctx.db.insert('quizzes', {
        title: quizTitle,
        purpose: faker.lorem.sentence(),
        businessProfileId,
        userId,
        slug,
        activeReleaseId: null,
        creationJobId: null,
      });
      quizIds.push(quizId);

      // Create a mock quiz payload
      const payload = createMockQuizPayload(quizTitle);

      // Create draft
      await ctx.db.insert('quizDrafts', {
        quizId,
        updatedAt: Date.now(),
        updatedBy: userId,
        payload,
      });

      // Create a published release
      const releaseId = await ctx.db.insert('quizReleases', {
        quizId,
        version: 1,
        publishedAt:
          Date.now() -
          faker.number.int({
            min: 1000 * 60 * 60 * 24,
            max: 1000 * 60 * 60 * 24 * 30,
          }),
        publishedBy: userId,
        payload,
      });
      releaseIds.push(releaseId);

      // Activate the release
      await ctx.db.patch(quizId, { activeReleaseId: releaseId });
    }

    // Generate leads over the past 30 days
    const now = Date.now();

    const submissionIds: Array<Id<'submissions'>> = [];
    const leadIds: Array<Id<'leads'>> = [];

    // Ensure we have at least one quiz to assign submissions to
    if (quizIds.length === 0 || releaseIds.length === 0) {
      throw new Error('No quizzes or releases created');
    }

    // Generate leads in batches for better performance
    const batchSize = 50;
    for (let batch = 0; batch < Math.ceil(numLeads / batchSize); batch++) {
      const leadsInBatch = Math.min(batchSize, numLeads - batch * batchSize);

      for (let i = 0; i < leadsInBatch; i++) {
        // Pick a random quiz/release
        const quizIdx = faker.number.int({ min: 0, max: quizIds.length - 1 });
        const quizId = quizIds[quizIdx]!;
        const releaseId = releaseIds[quizIdx]!;

        // Generate a timestamp within the past 30 days
        // Weight more recent dates higher
        const daysAgo =
          Math.pow(faker.number.float({ min: 0, max: 1 }), 1.5) * 30;
        const createdAt = now - daysAgo * 24 * 60 * 60 * 1000;

        // Generate realistic quiz metrics
        const startedAt =
          createdAt - faker.number.int({ min: 1000 * 30, max: 1000 * 60 * 10 }); // Started 30s-10min before completion
        const completedAt = createdAt;
        const durationMs = completedAt - startedAt;
        const nQuestionsAnswered = faker.number.int({ min: 3, max: 8 });

        // Generate mock answers
        const answers = Array.from(
          { length: nQuestionsAnswered },
          (_, idx) => ({
            questionId: `q${idx + 1}`,
            value: faker.helpers.arrayElement([
              'Option A',
              'Option B',
              'Option C',
            ]),
          })
        );

        const answersHash = faker.string.alphanumeric(32);

        // 80% chance of having a result (completed quiz)
        const hasResult = faker.datatype.boolean({ probability: 0.8 });
        const result = hasResult
          ? {
              renderedMarkdown: faker.lorem.paragraphs(2),
              cacheHit: faker.datatype.boolean(),
              genModel: 'gpt-4o-mini',
              genLatencyMs: faker.number.int({ min: 500, max: 3000 }),
              promptHash: faker.string.alphanumeric(32),
              tokenUsage: {
                inputTokens: faker.number.int({ min: 100, max: 500 }),
                outputTokens: faker.number.int({ min: 200, max: 800 }),
              },
            }
          : undefined;

        // Create submission
        const submissionId = await ctx.db.insert('submissions', {
          quizId,
          releaseId,
          createdAt,
          clientSessionId: faker.string.uuid(),
          answers,
          answersHash,
          result,
          metrics: {
            startedAt,
            completedAt,
            durationMs,
            nQuestionsAnswered,
          },
        });
        submissionIds.push(submissionId);

        // 70% chance of converting to a lead (provided email)
        const becomesLead = faker.datatype.boolean({ probability: 0.7 });

        if (becomesLead) {
          const firstName = faker.person.firstName();
          const lastName = faker.person.lastName();
          const fullName = `${firstName} ${lastName}`;
          const email = faker.internet
            .email({ firstName, lastName })
            .toLowerCase();

          // 60% chance of marketing consent
          const marketingConsent = faker.datatype.boolean({ probability: 0.6 });
          const consentAt = marketingConsent ? createdAt : undefined;

          const leadId = await ctx.db.insert('leads', {
            quizId,
            releaseId,
            submissionId,
            createdAt,
            email,
            firstName,
            lastName,
            fullName,
            name: fullName,
            phone: faker.datatype.boolean({ probability: 0.3 })
              ? faker.phone.number()
              : undefined,
            address: faker.datatype.boolean({ probability: 0.2 })
              ? faker.location.streetAddress()
              : undefined,
            marketingConsent,
            consentAt,
            privacyLink: 'https://example.com/privacy',
          });
          leadIds.push(leadId);
        }
      }
    }

    return {
      businessProfileId,
      quizIds,
      submissionIds,
      leadIds,
    };
  },
});

/**
 * Clear all seeded data for a specific user.
 * WARNING: This will delete ALL quizzes, submissions, and leads for the specified user.
 */
export const clearMockData = internalMutation({
  args: {
    userId: v.string(),
  },
  returns: v.object({
    deletedQuizzes: v.number(),
    deletedSubmissions: v.number(),
    deletedLeads: v.number(),
  }),
  handler: async (ctx, args) => {
    const userId = args.userId;

    // Get all quizzes for this user
    const quizzes = await ctx.db
      .query('quizzes')
      .withIndex('by_user', q => q.eq('userId', userId))
      .collect();

    const quizIds = quizzes.map(q => q._id);

    let deletedQuizzes = 0;
    let deletedSubmissions = 0;
    let deletedLeads = 0;

    // Delete all related data for each quiz
    for (const quizId of quizIds) {
      // Delete leads
      const leads = await ctx.db
        .query('leads')
        .withIndex('by_quiz_and_created_at', q => q.eq('quizId', quizId))
        .collect();

      for (const lead of leads) {
        await ctx.db.delete(lead._id);
        deletedLeads++;
      }

      // Delete submissions
      const submissions = await ctx.db
        .query('submissions')
        .withIndex('by_quiz', q => q.eq('quizId', quizId))
        .collect();

      for (const submission of submissions) {
        await ctx.db.delete(submission._id);
        deletedSubmissions++;
      }

      // Delete releases
      const releases = await ctx.db
        .query('quizReleases')
        .withIndex('by_quiz', q => q.eq('quizId', quizId))
        .collect();

      for (const release of releases) {
        await ctx.db.delete(release._id);
      }

      // Delete drafts
      const drafts = await ctx.db
        .query('quizDrafts')
        .withIndex('by_quiz', q => q.eq('quizId', quizId))
        .collect();

      for (const draft of drafts) {
        await ctx.db.delete(draft._id);
      }

      // Delete the quiz
      await ctx.db.delete(quizId);
      deletedQuizzes++;
    }

    return {
      deletedQuizzes,
      deletedSubmissions,
      deletedLeads,
    };
  },
});

/**
 * Helper function to create a minimal mock quiz payload
 */
function createMockQuizPayload(title: string): QuizDraftPayload {
  const numQuestions = faker.number.int({ min: 4, max: 7 });
  const questions = Array.from({ length: numQuestions }, _unused_idx => {
    const questionType = faker.helpers.arrayElement(['single', 'multi']);
    const baseQuestion = {
      id: faker.string.uuid(),
      prompt: faker.helpers.arrayElement([
        'What best describes your current situation?',
        'Which option resonates with you most?',
        "What's your primary goal?",
        'How would you describe yourself?',
        'What matters most to you?',
      ]),
      required: true,
      options: Array.from(
        { length: faker.number.int({ min: 3, max: 5 }) },
        () => ({
          id: faker.string.uuid(),
          label: faker.lorem.words(3),
        })
      ),
      allowCustomInput: false,
    };

    if (questionType === 'single') {
      return {
        ...baseQuestion,
        type: 'single' as const,
        validation: {},
      };
    } else {
      return {
        ...baseQuestion,
        type: 'multi' as const,
        validation: {
          minSelections: 1,
          maxSelections: 3,
        },
      };
    }
  });

  return {
    Q: questions,
    C: {
      theme: {
        primaryColor: '#3b82f6',
        textColor: '#1f2937',
        backgroundColor: '#ffffff',
        fontFamily: 'Inter',
        fontScale: 'md' as const,
        spaceScale: [0.9],
        radius: 'md' as const,
      },
      brandColor: faker.color.rgb(),
      welcome: {
        enabled: true,
        layout: 'full' as const,
        title,
        subtitle: faker.lorem.sentence(),
        ctaLabel: 'Get Started',
        image: null,
      },
      showProgress: true,
      displayAeryLogo: true,
      lead: {
        fields: ['email', 'fullName'] as const,
        marketingConsent: {
          label: 'I agree to receive marketing emails',
          required: false,
        },
      },
    },
    results: {
      prompt: faker.lorem.paragraph(),
      knobs: {
        length: 'medium' as const,
        tone: 'professional' as const,
      },
    },
  };
}
