/**
 * Onboarding chat finite state machine (pure reducer).
 * Models the predetermined onboarding flow as typed phases, events, and effects.
 * `transition(state, event)` returns a tuple: [nextState, effects]. Effects describe
 * async work (e.g., checkUrl, startBusinessResearch, startIdeation) and are executed
 * externally by the React hook. The machine also manages the UI message log: it appends
 * user/assistant messages and injects status loader messages, then updates those loaders
 * in place via tracked pending ids for smooth UX. All logic here is deterministic; no I/O.
 */
import { nanoid } from 'nanoid';
import type { OnboardingMessage } from '@aery/ai/ui';

export type OnboardingPhase =
  | 'askUrl'
  | 'checkingUrl'
  | 'verifyingSite'
  | 'confirmSite'
  | 'collectBusinessText'
  | 'researching'
  | 'askGoals'
  | 'readyToIdeate'
  | 'ideating'
  | 'done';

export type OnboardingEffect =
  | { kind: 'checkUrl'; url: string }
  | { kind: 'verifySite'; url: string }
  | { kind: 'startBusinessResearch'; url?: string; text?: string }
  | { kind: 'startIdeation' };

export type OnboardingState = {
  phase: OnboardingPhase;
  url?: string;
  summary?: string;
  businessText?: string;
  goals?: { hasIdeas: boolean; notes?: string } | null;

  messages: Array<OnboardingMessage>;
  effects: Array<OnboardingEffect>;
  pending: {
    checkingUrlMessageId?: string;
    verifyingSiteMessageId?: string;
    researchingMessageId?: string;
    ideatingMessageId?: string;
  };
};

export type OnboardingEvent =
  | { type: 'SUBMIT_URL'; url: string }
  | { type: 'SUBMIT_BUSINESS_TEXT'; text: string }
  | { type: 'APPEND_USER_MESSAGE'; text: string }
  | {
      type: 'URL_CHECK_RESOLVED';
      exists: boolean;
      finalUrl: string;
      status: number;
    }
  | { type: 'VERIFY_SITE_RESOLVED'; ok: boolean; confirmText?: string }
  | { type: 'CONFIRM_SITE'; confirmed: boolean }
  | { type: 'RESEARCH_READY' }
  | { type: 'STEP2_SET_PREFS'; hasIdeas: boolean; notes?: string }
  | { type: 'STEP2_CONFIRM' }
  | { type: 'PRESS_START_IDEATING' }
  | { type: 'IDEATION_READY' }
  | { type: 'RESET' };

// Message factory helpers (local; ids via nanoid)
const assistantText = (text: string, first?: boolean): OnboardingMessage => ({
  id: nanoid(),
  role: 'assistant',
  kind: 'text',
  text,
  first,
});

const userText = (text: string): OnboardingMessage => ({
  id: nanoid(),
  role: 'user',
  kind: 'text',
  text,
});

const statusMessage = (
  label: string,
  status: 'loading' | 'success' | 'error' = 'loading'
): OnboardingMessage => ({
  id: nanoid(),
  role: 'assistant',
  kind: 'status',
  label,
  status,
});

const confirmSite = (summary: string): OnboardingMessage => ({
  id: nanoid(),
  role: 'assistant',
  kind: 'confirm-site',
  summary,
});

const startIdeationCta = (): OnboardingMessage => ({
  id: nanoid(),
  role: 'assistant',
  kind: 'cta-start-ideation',
});

const checkUrlPrompt = (): OnboardingMessage => ({
  id: nanoid(),
  role: 'assistant',
  kind: 'check-url',
});

export function initialState(): OnboardingState {
  return {
    phase: 'askUrl',
    messages: [checkUrlPrompt()],
    effects: [],
    pending: {},
  };
}

function updateMessage(
  messages: Array<OnboardingMessage>,
  id: string,
  updater: (m: OnboardingMessage) => OnboardingMessage
): Array<OnboardingMessage> {
  return messages.map(m => (m.id === id ? updater(m) : m));
}

export function transition(
  state: OnboardingState,
  event: OnboardingEvent
): [OnboardingState, Array<OnboardingEffect>] {
  switch (state.phase) {
    case 'askUrl': {
      if (event.type === 'APPEND_USER_MESSAGE') {
        return [
          {
            ...state,
            messages: [...state.messages, userText(event.text)],
            effects: [],
          },
          [],
        ];
      }
      if (event.type === 'SUBMIT_URL') {
        const loader = statusMessage('Checking your website…', 'loading');
        return [
          {
            ...state,
            phase: 'checkingUrl',
            url: event.url,
            messages: [...state.messages, userText(event.url), loader],
            effects: [],
            pending: { ...state.pending, checkingUrlMessageId: loader.id },
          },
          [{ kind: 'checkUrl', url: event.url }],
        ];
      }
      if (event.type === 'SUBMIT_BUSINESS_TEXT') {
        const loader = statusMessage('Starting business research…', 'loading');
        return [
          {
            ...state,
            phase: 'researching',
            businessText: event.text,
            messages: [...state.messages, userText(event.text), loader],
            effects: [],
            pending: { ...state.pending, researchingMessageId: loader.id },
          },
          [{ kind: 'startBusinessResearch', text: event.text }],
        ];
      }
      break;
    }

    case 'checkingUrl': {
      if (event.type === 'URL_CHECK_RESOLVED') {
        const loaderId = state.pending.checkingUrlMessageId;
        if (event.exists) {
          const messagesAfterCheck =
            loaderId != null
              ? updateMessage(state.messages, loaderId, m =>
                  m.kind === 'status'
                    ? {
                        id: m.id,
                        role: 'assistant',
                        kind: 'status',
                        status: 'success',
                        label: 'Website found',
                      }
                    : m
                )
              : state.messages;

          const note = assistantText(
            'Great, it seems like the url exists! Let me go read up on it real quick.'
          );
          const verifying = statusMessage('Reading your website…', 'loading');
          return [
            {
              ...state,
              phase: 'verifyingSite',
              url: event.finalUrl,
              messages: [...messagesAfterCheck, note, verifying],
              effects: [],
              pending: {
                ...state.pending,
                checkingUrlMessageId: undefined,
                verifyingSiteMessageId: verifying.id,
              },
            },
            [{ kind: 'verifySite', url: event.finalUrl }],
          ];
        } else {
          const messagesAfterCheck =
            loaderId != null
              ? updateMessage(state.messages, loaderId, m =>
                  m.kind === 'status'
                    ? {
                        id: m.id,
                        role: 'assistant',
                        kind: 'status',
                        status: 'error',
                        label: "I couldn't load that URL.",
                      }
                    : m
                )
              : state.messages;

          return [
            {
              ...state,
              phase: 'askUrl',
              messages: [
                ...messagesAfterCheck,
                assistantText(
                  "I'm having a hard time accessing that site. Want to try again or just describe your business?"
                ),
              ],
              effects: [],
              pending: { ...state.pending, checkingUrlMessageId: undefined },
            },
            [],
          ];
        }
      }
      break;
    }

    case 'verifyingSite': {
      if (event.type === 'VERIFY_SITE_RESOLVED') {
        const loaderId = state.pending.verifyingSiteMessageId;
        if (event.ok && event.confirmText) {
          const messagesAfterVerify =
            loaderId != null
              ? updateMessage(state.messages, loaderId, m =>
                  m.kind === 'status'
                    ? {
                        id: m.id,
                        role: 'assistant',
                        kind: 'status',
                        status: 'success',
                        label: 'Read complete',
                      }
                    : m
                )
              : state.messages;

          return [
            {
              ...state,
              phase: 'confirmSite',
              messages: [
                ...messagesAfterVerify,
                confirmSite(event.confirmText),
              ],
              effects: [],
              pending: { ...state.pending, verifyingSiteMessageId: undefined },
            },
            [],
          ];
        }

        const messagesAfterVerify =
          loaderId != null
            ? updateMessage(state.messages, loaderId, m =>
                m.kind === 'status'
                  ? {
                      id: m.id,
                      role: 'assistant',
                      kind: 'status',
                      status: 'error',
                      label: "Couldn't verify that site.",
                    }
                  : m
              )
            : state.messages;

        return [
          {
            ...state,
            phase: 'askUrl',
            messages: [
              ...messagesAfterVerify,
              assistantText(
                "I'm having a hard time verifying the site. Want to try again or just describe your business?"
              ),
            ],
            effects: [],
            pending: { ...state.pending, verifyingSiteMessageId: undefined },
          },
          [],
        ];
      }
      break;
    }

    case 'confirmSite': {
      if (event.type === 'CONFIRM_SITE') {
        if (!event.confirmed) {
          return [
            {
              ...state,
              phase: 'askUrl',
              url: undefined,
              summary: undefined,
              messages: [
                ...state.messages,
                assistantText(
                  'No problem — what’s the right URL or tell us about your business?'
                ),
              ],
              effects: [],
            },
            [],
          ];
        }
        const loader = statusMessage('Starting business research…', 'loading');
        return [
          {
            ...state,
            phase: 'researching',
            messages: [...state.messages, loader],
            effects: [],
            pending: { ...state.pending, researchingMessageId: loader.id },
          },
          [{ kind: 'startBusinessResearch', url: state.url }],
        ];
      }
      break;
    }

    case 'researching': {
      if (event.type === 'RESEARCH_READY') {
        const loaderId = state.pending.researchingMessageId;
        const messages =
          loaderId != null
            ? updateMessage(state.messages, loaderId, m =>
                m.kind === 'status'
                  ? {
                      id: m.id,
                      role: 'assistant',
                      kind: 'status',
                      status: 'success',
                      label: 'Research complete',
                    }
                  : m
              )
            : state.messages;

        return [
          {
            ...state,
            phase: 'askGoals',
            messages: [
              ...messages,
              assistantText(
                'Do you have specific quiz ideas or goals, or should Aery propose the best one?'
              ),
            ],
            effects: [],
            pending: { ...state.pending, researchingMessageId: undefined },
          },
          [],
        ];
      }
      break;
    }

    case 'askGoals': {
      if (event.type === 'STEP2_SET_PREFS') {
        return [
          {
            ...state,
            goals: { hasIdeas: event.hasIdeas, notes: event.notes ?? '' },
            effects: [],
          },
          [],
        ];
      }
      if (event.type === 'STEP2_CONFIRM') {
        return [
          {
            ...state,
            phase: 'readyToIdeate',
            messages: [
              ...state.messages,
              assistantText('All set. Press “Start Ideating” to continue.'),
              startIdeationCta(),
            ],
            effects: [],
          },
          [],
        ];
      }
      break;
    }

    case 'readyToIdeate': {
      if (event.type === 'PRESS_START_IDEATING') {
        const loader = statusMessage('Starting ideation…', 'loading');
        return [
          {
            ...state,
            phase: 'ideating',
            messages: [...state.messages, loader],
            effects: [],
            pending: { ...state.pending, ideatingMessageId: loader.id },
          },
          [{ kind: 'startIdeation' }],
        ];
      }
      break;
    }

    case 'ideating': {
      if (event.type === 'IDEATION_READY') {
        const loaderId = state.pending.ideatingMessageId;
        const messages =
          loaderId != null
            ? updateMessage(state.messages, loaderId, m =>
                m.kind === 'status'
                  ? {
                      id: m.id,
                      role: 'assistant',
                      kind: 'status',
                      status: 'success',
                      label: 'Ideation started',
                    }
                  : m
              )
            : state.messages;
        return [
          {
            ...state,
            phase: 'done',
            messages,
            effects: [],
            pending: { ...state.pending, ideatingMessageId: undefined },
          },
          [],
        ];
      }
      break;
    }
  }
  return [state, []];
}
