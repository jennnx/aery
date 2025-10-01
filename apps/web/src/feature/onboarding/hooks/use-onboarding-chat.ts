/**
 * useOnboardingChat: React runner for the onboarding FSM.
 * Wraps the pure `transition` reducer with `useReducer`, exposes easy UI actions
 * (sendInput, confirmSite, setGoals, confirmStep2, startIdeating), and drains
 * side-effects emitted by the state machine. Effects are executed here and their
 * results are fed back as events (e.g., URL_CHECK_RESOLVED, RESEARCH_READY), keeping
 * business logic deterministic and testable in the reducer while the hook handles I/O.
 */
import { useCallback, useEffect, useMemo, useReducer } from 'react';
import { initialState, transition } from '../state/onboarding-machine';
import type {
  OnboardingEvent,
  OnboardingState,
} from '../state/onboarding-machine';

export type OnboardingServices = {
  checkUrl: (
    url: string
  ) => Promise<{ exists: boolean; status: number; finalUrl: string }>;
  verifySite: (url: string) => Promise<{ ok: boolean; confirmText?: string }>;
  startBusinessResearch: (args: {
    url?: string;
    text?: string;
  }) => Promise<void>;
  startIdeation: (args: {
    goals?: { hasIdeas: boolean; notes?: string } | null;
  }) => Promise<void>;
};

function reducer(
  state: OnboardingState,
  event: OnboardingEvent
): OnboardingState {
  const [next, effects] = transition(state, event);
  return { ...next, effects };
}

export function useOnboardingChat(services: OnboardingServices) {
  const [state, dispatch] = useReducer(reducer, initialState());

  // Drain side-effects emitted by the reducer
  useEffect(() => {
    if (state.effects.length === 0) return;
    const run = async () => {
      for (const fx of state.effects) {
        if (fx.kind === 'checkUrl') {
          const res = await services.checkUrl(fx.url);
          dispatch({
            type: 'URL_CHECK_RESOLVED',
            exists: res.exists,
            finalUrl: res.finalUrl,
            status: res.status,
          });
        } else if (fx.kind === 'verifySite') {
          const res = await services.verifySite(fx.url);
          dispatch({
            type: 'VERIFY_SITE_RESOLVED',
            ok: res.ok,
            confirmText: res.confirmText,
          });
        } else if (fx.kind === 'startBusinessResearch') {
          await services.startBusinessResearch({ url: fx.url, text: fx.text });
          dispatch({ type: 'RESEARCH_READY' });
        } else if (fx.kind === 'startIdeation') {
          await services.startIdeation({ goals: state.goals ?? null });
          dispatch({ type: 'IDEATION_READY' });
        }
      }
    };
    void run();
  }, [state.effects, services, state.goals]);

  // UI Actions
  const sendInput = useCallback(
    (text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      if (state.phase === 'askUrl') {
        if (/^https?:\/\//i.test(trimmed)) {
          dispatch({ type: 'SUBMIT_URL', url: trimmed });
        } else {
          dispatch({ type: 'SUBMIT_BUSINESS_TEXT', text: trimmed });
        }
      }
    },
    [state.phase]
  );

  const confirmSite = useCallback((confirmed: boolean) => {
    dispatch({ type: 'CONFIRM_SITE', confirmed });
  }, []);

  const appendUserMessage = useCallback((text: string) => {
    if (!text.trim()) return;
    dispatch({ type: 'APPEND_USER_MESSAGE', text });
  }, []);

  const submitNoWebsite = useCallback(() => {
    dispatch({
      type: 'SUBMIT_BUSINESS_TEXT',
      text: "I don't have a business website",
    });
  }, []);

  const setGoals = useCallback((hasIdeas: boolean, notes?: string) => {
    dispatch({ type: 'STEP2_SET_PREFS', hasIdeas, notes });
  }, []);

  const confirmStep2 = useCallback(
    () => dispatch({ type: 'STEP2_CONFIRM' }),
    []
  );
  const startIdeating = useCallback(
    () => dispatch({ type: 'PRESS_START_IDEATING' }),
    []
  );

  // Derived UI state
  const inputDisabled = useMemo(() => {
    return (
      state.phase === 'checkingUrl' ||
      state.phase === 'researching' ||
      state.phase === 'ideating'
    );
  }, [state.phase]);

  const inputPlaceholder = useMemo(() => {
    if (state.phase === 'askUrl') {
      return 'Paste your business URL or describe your business…';
    }
    if (state.phase === 'collectBusinessText') {
      return 'Tell us about your business…';
    }
    return '';
  }, [state.phase]);

  return {
    state,
    messages: state.messages,
    ui: {
      inputDisabled,
      inputPlaceholder,
      inputPrefix: state.phase === 'askUrl' ? 'https://' : undefined,
    },
    actions: {
      sendInput,
      confirmSite,
      setGoals,
      confirmStep2,
      startIdeating,
      appendUserMessage,
      submitNoWebsite,
    },
  } as const;
}
