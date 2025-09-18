import { assign, fromPromise, setup } from 'xstate';
import {
  WELCOME_MESSAGES,
  ASK_IDEA_MESSAGES,
  ASK_GOAL_MESSAGES,
  EXTRA_DETAILS_MESSAGES,
  PROCESSING_PLACEHOLDER_MESSAGES,
} from './new-quiz-prompts';

type ChatMessage = {
  id: string;
  role: 'assistant' | 'user';
  content: string;
};

const createMessageId = (): string =>
  'id-' + Math.random().toString(36).slice(2);

const randomOf = <T>(array: Array<T>): T => {
  if (array.length === 0) {
    throw new Error('randomOf received an empty array');
  }
  const index = Math.floor(Math.random() * array.length);
  return array[index]!;
};

type NewQuizContext = {
  goalText?: string;
  ideaText?: string;
  extraDetails?: string;
  messages: Array<ChatMessage>;
  // Shared prompt-loading plumbing
  pendingAssistantMessageId?: string;
  promptPool?: Array<string>;
  nextStateAfterPrompt?:
    | 'welcome'
    | 'captureIdea'
    | 'captureGoal'
    | 'extraDetails'
    | 'summary'
    | 'ideateLoading'
    | 'ideateError'
    | 'chooseQuizIdea'
    | 'done';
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

/*
Flow overview:
- bootstrap prepares the welcome pool via preparePrompt, then immediately enters promptLoading.
- promptLoading appends a pending assistant message, invokes pickPrompt (async actor with a small delay),
  and onDone replaces that pending message with the chosen text, then transitions to promptRoute.
- promptRoute uses 'always' transitions with guards that read nextStateAfterPrompt (set by preparePrompt)
  to route synchronously to the intended next state.
- User events (e.g., submit idea/goal) use assign to update context and preparePrompt to configure the next
  assistant prompt and destination. START_OVER clears prompt plumbing and returns to bootstrap.
- All prompt text flows through invoke + onDone, avoiding late-result glitches if the user navigates away.
*/
export const newQuizMachine = setup({
  types: {
    context: {} as NewQuizContext,
    events: {} as NewQuizEventObject,
  },
  actors: {
    /*
    pickPrompt is an async child actor (fromPromise). It simulates "thinking"
    with a short delay, then returns one string from the configured pool.
    When it resolves, XState emits a done event whose event.output is the chosen string.
    */
    pickPrompt: fromPromise(
      async ({
        input,
      }: {
        input: { pool: Array<string> };
      }): Promise<string> => {
        // Artificial delay for UX/testing; simulates thinking time
        const delayMs = 250 + Math.floor(Math.random() * 750);
        await new Promise(resolve => setTimeout(resolve, delayMs));
        return randomOf(input.pool);
      }
    ),
  },
  guards: {
    nextIsWelcome: ({ context }) => context.nextStateAfterPrompt === 'welcome',
    nextIsCaptureIdea: ({ context }) =>
      context.nextStateAfterPrompt === 'captureIdea',
    nextIsCaptureGoal: ({ context }) =>
      context.nextStateAfterPrompt === 'captureGoal',
    nextIsExtraDetails: ({ context }) =>
      context.nextStateAfterPrompt === 'extraDetails',
    nextIsSummary: ({ context }) => context.nextStateAfterPrompt === 'summary',
    nextIsIdeateLoading: ({ context }) =>
      context.nextStateAfterPrompt === 'ideateLoading',
    nextIsIdeateError: ({ context }) =>
      context.nextStateAfterPrompt === 'ideateError',
    nextIsChooseQuizIdea: ({ context }) =>
      context.nextStateAfterPrompt === 'chooseQuizIdea',
    nextIsDone: ({ context }) => context.nextStateAfterPrompt === 'done',
  },
  actions: {
    /* Reset all context and prompt plumbing. */
    startOver: assign({
      goalText: undefined,
      ideaText: undefined,
      extraDetails: undefined,
      messages: [],
      pendingAssistantMessageId: undefined,
      promptPool: undefined,
      nextStateAfterPrompt: undefined,
    }),
    appendUserMessage: assign(({ context }, params: { content: string }) => {
      const content = (params?.content ?? '').trim();
      if (!content) return {};
      const next: ChatMessage = {
        id: createMessageId(),
        role: 'user',
        content,
      };
      return { messages: [...context.messages, next] };
    }),
    /* Push a single assistant message with empty content; UI shows a spinner.
       We keep its id so we can replace this exact message when the prompt resolves. */
    appendPendingAssistantMessage: assign(({ context }) => {
      const pendingId = createMessageId();
      const next: ChatMessage = {
        id: pendingId,
        role: 'assistant',
        content: '',
      };
      return {
        messages: [...context.messages, next],
        pendingAssistantMessageId: pendingId,
      };
    }),
    /* Replace the pending assistant message content with the picked prompt,
       then clear plumbing fields. */
    replacePendingWithFinalPrompt: assign(
      ({ context }, params: { finalContent: string }) => {
        const id = context.pendingAssistantMessageId;
        if (!id) return {};
        const updated = context.messages.map(m =>
          m.id === id ? { ...m, content: params.finalContent } : m
        );
        return {
          messages: updated,
          pendingAssistantMessageId: undefined,
          promptPool: undefined,
        };
      }
    ),
    /* Configure which pool to pick from and which state to route to once picking completes. */
    preparePrompt: assign(
      (
        _,
        params: {
          pool: Array<string>;
          next: NewQuizContext['nextStateAfterPrompt'];
        }
      ) => ({
        promptPool: params.pool,
        nextStateAfterPrompt: params.next,
      })
    ),
  },
}).createMachine({
  id: 'newQuiz',
  initial: 'bootstrap',
  context: { messages: [] },
  on: {
    'event.START_OVER': {
      target: '.bootstrap',
      actions: 'startOver',
    },
  },
  states: {
    /* Seed the first assistant prompt (welcome) using the shared flow. */
    bootstrap: {
      entry: {
        type: 'preparePrompt',
        params: { pool: WELCOME_MESSAGES, next: 'welcome' },
      },
      always: 'promptLoading',
    },
    welcome: {
      on: {
        'event.BRANCH_HAS_IDEA': {
          target: 'promptLoading',
          actions: [
            {
              type: 'appendUserMessage',
              params: { content: 'I have an idea' },
            },
            {
              type: 'preparePrompt',
              params: { pool: ASK_IDEA_MESSAGES, next: 'captureIdea' },
            },
          ],
        },
        'event.BRANCH_NO_IDEA': {
          target: 'promptLoading',
          actions: [
            {
              type: 'appendUserMessage',
              params: { content: 'I want you to help me brainstorm' },
            },
            {
              type: 'preparePrompt',
              params: { pool: ASK_GOAL_MESSAGES, next: 'captureGoal' },
            },
          ],
        },
      },
    },
    captureIdea: {
      on: {
        'event.SUBMIT_IDEA': {
          target: 'promptLoading',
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
              type: 'preparePrompt',
              params: {
                pool: PROCESSING_PLACEHOLDER_MESSAGES,
                next: 'done',
              },
            },
          ],
        },
      },
    },
    captureGoal: {
      on: {
        'event.CHOOSE_GOAL': {
          target: 'promptLoading',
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
              type: 'preparePrompt',
              params: { pool: EXTRA_DETAILS_MESSAGES, next: 'extraDetails' },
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
    /* Shared loading state that renders a pending assistant message,
       invokes the picker, and swaps in the final text onDone. */
    promptLoading: {
      entry: 'appendPendingAssistantMessage',
      invoke: {
        src: 'pickPrompt',
        input: ({ context }: { context: NewQuizContext }) => ({
          pool: context.promptPool ?? [],
        }),
        onDone: {
          target: 'promptRoute',
          actions: {
            type: 'replacePendingWithFinalPrompt',
            params: ({ event }) => ({
              finalContent: event.output,
            }),
          },
        },
      },
    },
    /* Synchronous router that reads nextStateAfterPrompt and jumps immediately. */
    promptRoute: {
      always: [
        { guard: 'nextIsWelcome', target: 'welcome' },
        { guard: 'nextIsCaptureIdea', target: 'captureIdea' },
        { guard: 'nextIsCaptureGoal', target: 'captureGoal' },
        { guard: 'nextIsExtraDetails', target: 'extraDetails' },
        { guard: 'nextIsSummary', target: 'summary' },
        { guard: 'nextIsIdeateLoading', target: 'ideateLoading' },
        { guard: 'nextIsIdeateError', target: 'ideateError' },
        { guard: 'nextIsChooseQuizIdea', target: 'chooseQuizIdea' },
        { guard: 'nextIsDone', target: 'done' },
        { target: 'welcome' },
      ],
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
