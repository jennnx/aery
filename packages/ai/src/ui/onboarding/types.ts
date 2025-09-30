import type { UIMessage, UIMessagePart } from 'ai';

export type OnboardingMessage = UIMessage<
  {
    isFirstMessage?: boolean;
  },
  never,
  never
>;

export type OnboardingMessagePart = UIMessagePart<never, never>;
