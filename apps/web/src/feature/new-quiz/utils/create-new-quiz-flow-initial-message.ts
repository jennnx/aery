const INTRO_MESSAGES = [
  "Hey, let's get your new quiz rolling. First question — do you already have a specific quiz idea in mind?",
  'Hey there! Ready to create your new quiz? First off — do you have a particular quiz concept already figured out?',
  "Hi! Let's start building your quiz. Quick question first — is there a specific quiz idea you already have in mind?",
  'Hello! Time to get your quiz creation started. To begin with — do you already have a defined quiz concept ready to go?',
  "Hey! Let's kick off your new quiz. Starting question — have you already got a specific quiz idea in mind?",
  'Hi there! Ready to build your quiz? First things first — do you have a particular quiz concept already planned out?',
  "Hello! Let's get your quiz rolling. Initial question — is there a specific quiz idea you already have in mind?",
  'Hey! Time to create your new quiz. First up — do you already have a defined quiz concept ready to work with?',
  "Hi! Let's start your quiz creation process. To start — have you already got a specific quiz idea in mind?",
  'Hello there! Ready to build your quiz? First question — is there a particular quiz concept you already have figured out?',
];

const YES_IDEA_MESSAGE = 'Yes, I have a specific quiz idea in mind.';
const NO_IDEA_MESSAGE = 'No, help me brainstorm.';

const getRandomIntroMessage = (): string => {
  return INTRO_MESSAGES[Math.floor(Math.random() * INTRO_MESSAGES.length)]!;
};

export function createNewQuizInitialMessages() {
  return [
    {
      id: 'new-quiz-initial-message',
      role: 'assistant' as const,
      parts: [
        {
          type: 'tool-createMultipleChoiceMessageTool' as const,
          toolCallId: 'new-quiz-initial-tool',
          state: 'input-available' as const,
          input: {
            message: getRandomIntroMessage(),
            options: [
              { label: YES_IDEA_MESSAGE, letter: 'A' },
              { label: NO_IDEA_MESSAGE, letter: 'B' },
            ],
            allowCustomInput: false,
          },
        },
        {
          type: 'tool-chooseIdea' as const,
          toolCallId: 'choose-idea-dummy',
          state: 'input-available' as const,
          input: [
            {
              ideaName: 'BenchMark My Funnel',
              ideaOneLiner:
                'Assess your SaaS funnel health vs. peers in 3 minutes.',
              ideaFullDescription:
                'A diagnostic quiz that benchmarks key funnel metrics (visit→signup, signup→activation, activation→paid) and pinpoints the top 2 bottlenecks with tactical next steps.',
              ideaSupportingStat: {
                text: 'Companies that fix top-of-funnel friction see a 20–40% lift.',
                source: 'https://www.mixpanel.com/blog/conversion-rates-saas/',
              },
              ideaSlot: 'best' as const,
            },
            {
              ideaName: 'ICP Fit Finder',
              ideaOneLiner: 'Match prospects to the right plan and messaging.',
              ideaFullDescription:
                'A product-plan matcher that segments leads by company size, pain area, and urgency. Outputs a tailored plan recommendation and an email sequence starter.',
              ideaSupportingStat: {
                text: 'Personalized plan flows increase conversions by 10–15%.',
                source: 'https://www.mckinsey.com/featured-insights',
              },
              ideaSlot: 'runner_up' as const,
            },
            {
              ideaName: 'Growth Motion Selector',
              ideaOneLiner:
                'Choose your dominant growth motion in under 2 minutes.',
              ideaFullDescription:
                'A creative self-typing quiz that classifies the user’s current growth motion (PLG, SLG, MLG) and suggests a short 14‑day experiment roadmap.',
              ideaSupportingStat: {
                text: 'Teams with focused growth motions execute experiments 30% faster.',
                source: '',
              },
              ideaSlot: 'creative' as const,
            },
          ],
        },
      ],
    },
  ];
}
