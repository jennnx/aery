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
] as const;

const YES_IDEA_MESSAGE = 'Yes, I have a specific quiz idea in mind.';
const NO_IDEA_MESSAGE = 'No, help me brainstorm.';

const getRandomIntroMessage = (): string =>
  INTRO_MESSAGES[Math.floor(Math.random() * INTRO_MESSAGES.length)] ?? INTRO_MESSAGES[0];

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
      ],
    },
  ];
}
