import {
  AssistantMessage,
  UserMessage,
} from '@aery/quiz-ui/components/message';
import type { OnboardingMessagePart } from '../types';

const isString = (value: unknown): value is string => typeof value === 'string';

export interface OnboardingTextPartOptions {
  isFirstMessage: boolean;
  index: number;
  messageId: string;
  role: 'assistant' | 'user' | 'system';
}

export function renderOnboardingTextPart(
  part: OnboardingMessagePart,
  options: OnboardingTextPartOptions
): React.ReactNode {
  if (!isTextPart(part)) return null;

  const { isFirstMessage, index, messageId, role } = options;

  if (role === 'assistant') {
    return (
      <AssistantMessage
        key={`${messageId}-assistant-text-${index}`}
        message={part.text}
        messageContentClassName="mt-1"
        avatarLayoutId={isFirstMessage ? 'onboarding-cat' : undefined}
      />
    );
  }

  if (role === 'user') {
    return (
      <UserMessage
        key={`${messageId}-user-text-${index}`}
        message={part.text}
      />
    );
  }

  return null;
}

type TextPart = OnboardingMessagePart & {
  type: 'text';
  text: string;
};

const isTextPart = (part: OnboardingMessagePart): part is TextPart => {
  return part.type === 'text' && isString((part as { text?: unknown }).text);
};
