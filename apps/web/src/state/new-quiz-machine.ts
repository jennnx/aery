import { assign, setup } from 'xstate';

type ChatMessage = {
  id: string;
  role: 'assistant' | 'user';
  content: string;
};

const createMessageId = (): string =>
  'id-' + Math.random().toString(36).slice(2);

type NewQuizContext = {
  goalText?: string;
  ideaText?: string;
  extraDetails?: string;
  messages: Array<ChatMessage>;
};

type NewQuizEvents =
  | 'event.BRANCH_HAS_IDEA'
  | 'event.BRANCH_NO_IDEA'
  | 'event.IDEATE'
  | 'event.IDEATE_SUCCESS'
  | 'event.IDEATE_ERROR'
  | 'event.CHOOSE_QUIZ_IDEA'
  | 'event.START_OVER';
type SubmitIdeaEvent = { type: 'event.SUBMIT_IDEA'; ideaText: string };
type ChooseGoalEvent = { type: 'event.CHOOSE_GOAL'; goalText: string };
type SubmitExtraDetailsEvent = {
  type: 'event.SUBMIT_EXTRA_DETAILS';
  extraDetails: string;
};

type NewQuizEventObject =
  | SubmitIdeaEvent
  | ChooseGoalEvent
  | SubmitExtraDetailsEvent
  | {
      type: NewQuizEvents;
    };

export const newQuizMachine = setup({
  types: {
    context: {} as NewQuizContext,
    events: {} as NewQuizEventObject,
  },
  guards: {
    messagesEmpty: ({ context }) => context.messages.length === 0,
  },
  actions: {
    startOver: assign({
      goalText: undefined,
      ideaText: undefined,
      extraDetails: undefined,
      messages: [],
    }),
    appendUserMessage: ({ context }, params: { content: string }) => {
      const content = (params?.content ?? '').trim();
      if (!content) return;
      const next: ChatMessage = {
        id: createMessageId(),
        role: 'user',
        content,
      };
      context.messages.push(next);
    },
    appendAssistantMessage: ({ context }, params: { content: string }) => {
      const content = (params?.content ?? '').trim();
      if (!content) return;
      const next: ChatMessage = {
        id: createMessageId(),
        role: 'assistant',
        content,
      };
      context.messages.push(next);
    },
  },
}).createMachine({
  id: 'newQuiz',
  initial: 'welcome',
  context: { messages: [] },
  on: {
    'event.START_OVER': {
      target: '.welcome',
      actions: 'startOver',
    },
  },
  states: {
    welcome: {
      // Need to initialize with assign to let React re-render the component
      entry: assign({
        messages: () => [
          {
            id: createMessageId(),
            role: 'assistant',
            content: 'Welcome! Do you already have a quiz idea in mind?',
          },
        ],
      }),
      on: {
        'event.BRANCH_HAS_IDEA': {
          target: 'captureIdea',
          actions: [
            {
              type: 'appendUserMessage',
              params: { content: 'I have an idea' },
            },
            {
              type: 'appendAssistantMessage',
              params: {
                content: 'Great—drop the idea here in a sentence or two.',
              },
            },
          ],
        },
        'event.BRANCH_NO_IDEA': {
          target: 'captureGoal',
          actions: [
            {
              type: 'appendUserMessage',
              params: { content: 'I want you to help me brainstorm' },
            },
            {
              type: 'appendAssistantMessage',
              params: {
                content: "Got it. What's your primary goal for this quiz?",
              },
            },
          ],
        },
      },
    },
    captureIdea: {
      on: {
        'event.SUBMIT_IDEA': {
          target: 'done',
          actions: [
            {
              type: 'appendUserMessage',
              params: ({ event }: { event: NewQuizEventObject }) => ({
                content: 'ideaText' in event ? event.ideaText : '',
              }),
            },
            assign({
              ideaText: ({ event }) =>
                'ideaText' in event ? event.ideaText : undefined,
            }),
            {
              type: 'appendAssistantMessage',
              params: { content: 'Nice. I’ll use that as the seed idea.' },
            },
          ],
        },
      },
    },
    captureGoal: {
      on: {
        'event.CHOOSE_GOAL': {
          target: 'extraDetails',
          actions: [
            {
              type: 'appendUserMessage',
              params: ({ event }: { event: NewQuizEventObject }) => ({
                content: 'goalText' in event ? event.goalText : '',
              }),
            },
            assign({
              goalText: ({ event }) =>
                'goalText' in event ? event.goalText : undefined,
            }),
            {
              type: 'appendAssistantMessage',
              params: {
                content:
                  'Any extra details or constraints I should keep in mind?',
              },
            },
          ],
        },
      },
    },
    extraDetails: {
      on: {
        'event.SUBMIT_EXTRA_DETAILS': {
          target: 'summary',
          actions: [
            {
              type: 'appendUserMessage',
              params: ({ event }) => ({
                content: event.extraDetails,
              }),
            },
            assign({
              extraDetails: ({ event }) =>
                'extraDetails' in event ? event.extraDetails : undefined,
            }),
          ],
        },
      },
    },
    summary: {
      on: {
        'event.IDEATE': {
          target: 'ideateLoading',
        },
      },
    },
    ideateLoading: {
      on: {
        'event.IDEATE_SUCCESS': {
          target: 'chooseQuizIdea',
        },
        'event.IDEATE_ERROR': {
          target: 'ideateError',
        },
      },
    },
    ideateError: {
      on: {
        'event.IDEATE': {
          target: 'ideateLoading',
        },
      },
    },
    chooseQuizIdea: {
      on: {
        'event.CHOOSE_QUIZ_IDEA': {
          target: 'done',
        },
      },
    },
    done: {
      type: 'final',
    },
  },
});
