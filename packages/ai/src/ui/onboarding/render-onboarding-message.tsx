import type { ReactNode } from 'react';

import type { OnboardingMessage } from './types';
import { renderOnboardingTextPart } from './parts/render-onboarding-text-part';

export function renderOnboardingMessage(message: OnboardingMessage): ReactNode {
  return message.parts
    ?.map((part, index) => {
      switch (part.type) {
        case 'text':
          return renderOnboardingTextPart(part, {
            isFirstMessage: message.metadata?.isFirstMessage ?? false,
            index,
            messageId: message.id,
            role: message.role,
          });
        default:
          return null;
      }
    })
    .filter((node): node is ReactNode => node != null);
}
