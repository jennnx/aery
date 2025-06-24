import { QuizArchetype, QuizSubtype } from '$/generated/prisma/client';

type QuizSubtypeDefinition = {
  description?: string;
  examples: string[];
};

type QuizArchetypeDefinition = {
  description: string;
  subtypes: Partial<Record<QuizSubtype, QuizSubtypeDefinition>>;
};

export const QUIZ_ARCHETYPE_DEFINITIONS: Record<
  QuizArchetype,
  QuizArchetypeDefinition
> = {
  [QuizArchetype.DIAGNOSTIC_ASSESSMENT]: {
    description:
      "These function like an expert consultation, evaluating a user's situation to identify problems, knowledge gaps, or areas for improvement. They are ideal for service-based businesses, coaches, and consultants in the middle-of-funnel to qualify leads and demonstrate expertise.",
    subtypes: {
      [QuizSubtype.KNOWLEDGE_TEST]: {
        description:
          '**Best for:** Engaging a top-of-funnel audience and segmenting them by expertise. This is excellent for education-based businesses, B2B companies in complex fields, or any brand wanting to establish authority. The goal is to make the user curious about their knowledge gaps, priming them for educational content or products.',
        examples: [
          'Test Your SEO Knowledge',
          "What's Your Health & Fitness IQ?",
          'How Much Do You Know About WordPress?',
        ],
      },
      [QuizSubtype.READINESS_ASSESSMENT]: {
        description:
          '**Best for:** Targeting users in the consideration (middle) stage of the funnel. This quiz helps qualify leads by determining if they are ready for a significant purchase or commitment. It is perfectly suited for high-ticket services, SaaS companies, and major life-event products (e.g., real estate, financial planning).',
        examples: [
          'Are You Ready to Invest in Real Estate?',
          'Is It Time for a Full Website Redesign?',
          'Are You Ready to Benefit from Content Marketing?',
        ],
      },
      [QuizSubtype.HEALTH_WELLNESS_DIAGNOSTIC]: {
        description:
          "**Best for:** Health, wellness, and beauty brands building trust with a new audience. This quiz taps into a user's desire to solve a personal health or wellness issue. It is a powerful tool for lead generation at the top-of-funnel, leading naturally to product recommendations or regimen suggestions.",
        examples: [
          "What's Wrong with Your Golf Swing?",
          'Are You At Risk For Gut Disease?',
          'What is My Scalp Type?',
        ],
      },
      [QuizSubtype.BUSINESS_PERFORMANCE_AUDIT]: {
        description:
          "**Best for:** B2B service providers, consultants, and SaaS companies targeting sophisticated business owners or managers. This is a high-value, middle-of-funnel lead magnet that diagnoses a specific pain point in a user's business, positioning the quiz creator as an expert problem-solver.",
        examples: [
          "What's Holding Your Business Back Right Now?",
          'The Sales Pipeline Bottleneck Analyzer',
          'How Mature is Your Cybersecurity Protocol?',
        ],
      },
      [QuizSubtype.COMPETITIVE_BENCHMARK]: {
        description:
          "**Best for:** B2B companies in established industries where performance metrics are key (e.g., marketing, sales, finance, operations). This quiz leverages a powerful psychological trigger: social comparison. It doesn't just diagnose a user's problem; it shows them how their performance stacks up against their peers, competitors, or industry leaders. This creates a strong sense of urgency and positions the quiz creator as an authority with valuable industry data.",
        examples: [
          'How Does Your Marketing ROI Compare to the Industry Average?',
          "Benchmark Your Sales Team's Closing Rate",
          'Is Your Company Culture Outpacing Your Competitors?',
        ],
      },
      [QuizSubtype.CALCULATOR_FORECASTER]: {
        description:
          '**Best for:** Industries where a tangible number or financial outcome is a key selling point (e.g., finance, solar, marketing agencies). This highly practical, bottom-of-funnel tool provides immediate, tangible utility and is excellent for capturing high-intent leads who are close to making a purchasing decision.',
        examples: [
          'Marketing ROI Calculator',
          'Retirement Savings Forecaster',
          'How Much Can You Save By Switching to Solar?',
        ],
      },
    },
  },
  [QuizArchetype.RECOMMENDATION_SOLUTION]: {
    description:
      'These act as a personalized shopping assistant or an interactive guide, recommending the most suitable product, service, or plan. This archetype is a workhorse for e-commerce and direct-to-consumer brands to drive sales and improve conversion rates.',
    subtypes: {
      [QuizSubtype.PRODUCT_RECOMMENDER]: {
        description:
          '**Best for:** E-commerce brands with a broad product catalog, especially in lifestyle, tech, or hobbyist markets. This is perfect for helping new, top-of-funnel visitors overcome choice paralysis, guiding them directly to a relevant product page and shortening the path to purchase.',
        examples: [
          'The Coffee Matchmaker: Find Your Perfect Blend',
          'Which University Major is Right for You?',
          'Find Your Perfect Bed for a Better Night_s Sleep',
        ],
      },
      [QuizSubtype.STYLE_SHADE_FINDER]: {
        description:
          '**Best for:** The fashion, beauty, and home decor industries. This quiz addresses a common and personal customer pain point: finding the perfect fit or shade online. It is a powerful conversion tool for middle-of-funnel customers, reducing returns and increasing purchase confidence.',
        examples: [
          'Find Your Perfect Eyeglass Frames',
          "What's Your Exact Foundation Shade?",
          'Discover Your Personal Home Decor Style',
        ],
      },
      [QuizSubtype.GIFT_FINDER]: {
        description:
          "**Best for:** Any e-commerce or retail business, especially during peak holiday or gift-giving seasons (e.g., Christmas, Valentine's Day, Mother's Day). This quiz targets a user with a specific, urgent need, making it a high-converting, bottom-of-funnel tool that can dramatically boost seasonal sales.",
        examples: [
          'Find the Perfect Holiday Gift for Your Dad',
          "What's Her Anniversary Style?",
          'The Ultimate Birthday Gift Finder for Friends',
        ],
      },
      [QuizSubtype.PLAN_SERVICE_MATCHER]: {
        description:
          '**Best for:** Service-based businesses or SaaS companies with tiered pricing or multiple service offerings. This quiz acts as an intelligent onboarding specialist, guiding middle-of-funnel leads to the most appropriate plan, which improves lead quality and customer satisfaction from day one.',
        examples: [
          'Find the Right Insurance Coverage For Your Life Stage',
          'Which Software Plan is Best For Your Team?',
          'Get Matched With Your Ideal Personal Trainer',
        ],
      },
      [QuizSubtype.SOLUTION_BUILDER]: {
        description:
          "**Best for:** B2B service or SaaS businesses with customizable offerings (e.g., web design agencies, consultants, software with modular pricing). This is a bottom-of-the-funnel powerhouse. Instead of just recommending a plan, it allows the user to 'build' their own solution or receive a preliminary quote. This shifts the user's mindset from passive Browse to active buying, providing you with a lead who has already outlined their exact needs and budget.",
        examples: [
          'Build Your Custom Digital Marketing Package in 2 Minutes',
          'Configure Your Ideal SaaS Plan and Get a Quote',
          'Calculate the Cost of Your Custom Software Project',
        ],
      },
    },
  },
  [QuizArchetype.PERSONALITY_ARCHETYPE]: {
    description:
      'These categorize users into a specific "type" or "persona" based on their traits, values, or preferences, tapping into the desire for self-discovery. They are exceptionally viral and ideal for top-of-funnel brand awareness and audience growth.',
    subtypes: {
      [QuizSubtype.CLASSIC_WHAT_X_ARE_YOU]: {
        description:
          '**Best for:** Brands with a strong personality and a desire for high social media engagement (top-of-funnel). This is the quintessential "viral quiz." It works well for almost any industry, from B2C to B2B, by associating the user\'s identity with a fun, relatable outcome tied to the brand.',
        examples: [
          'What Type of Entrepreneur Are You?',
          'Which Houseplant Matches Your Personality?',
          'What Kind of Pusheen Are You?',
        ],
      },
      [QuizSubtype.VALUES_PHILOSOPHY_ALIGNER]: {
        description:
          '**Best for:** Mission-driven or thought-leading brands that want to build a community around shared values. This quiz attracts a thoughtful, top-of-funnel audience and segments them based on psychographics. It is excellent for non-profits, consultancies, and personal brands.',
        examples: [
          "What's Your Investing Philosophy?",
          'Which Productivity Method is Right for You?',
          'Discover Your Ayurvedic Dosha Type',
        ],
      },
      [QuizSubtype.CREATIVE_ABSTRACT_ARCHETYPE]: {
        description:
          '**Best for:** Creative agencies, design-focused brands, and thought leaders looking to attract an audience that values innovation and self-expression. This quiz is about aspiration and identity, making it a powerful top-of-funnel tool for building brand affinity and starting a conversation.',
        examples: [
          "What's Your Creative Type?",
          'What Kind of Traveler Are You?',
          "Uncover Your Brand's Archetype",
        ],
      },
    },
  },
};
