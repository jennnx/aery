export type OnboardingRole = 'assistant' | 'user';

type BaseMessage = {
  id: string;
  role: OnboardingRole;
  first?: boolean;
};

export type AssistantTextMessage = BaseMessage & {
  role: 'assistant';
  kind: 'text';
  text: string;
};

export type AssistantStatusMessage = BaseMessage & {
  role: 'assistant';
  kind: 'status';
  status: 'loading' | 'success' | 'error';
  label: string;
};

export type AssistantCheckUrlMessage = BaseMessage & {
  role: 'assistant';
  kind: 'check-url';
  prompt?: string;
};

export type AssistantConfirmSiteMessage = BaseMessage & {
  role: 'assistant';
  kind: 'confirm-site';
  summary: string;
};

export type AssistantCtaStartIdeationMessage = BaseMessage & {
  role: 'assistant';
  kind: 'cta-start-ideation';
};

export type UserTextMessage = BaseMessage & {
  role: 'user';
  kind: 'text';
  text: string;
};

export type OnboardingMessage =
  | AssistantTextMessage
  | AssistantStatusMessage
  | AssistantCheckUrlMessage
  | AssistantConfirmSiteMessage
  | AssistantCtaStartIdeationMessage
  | UserTextMessage;

// Minimal text part type used by the text renderer helper.
export type OnboardingMessagePart = { type: 'text'; text: string };
