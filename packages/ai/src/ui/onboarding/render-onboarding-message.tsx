import type { ReactNode } from 'react';
import { Loader } from '@aery/ui/components/loader';
import type { OnboardingMessage, OnboardingMessagePart } from './types';
import { renderOnboardingTextPart } from './parts/render-onboarding-text-part';
import { renderOnboardingCheckUrlPart } from './parts/render-onboarding-check-url-part';

export function renderOnboardingMessage(
  message: OnboardingMessage,
  opts?: {
    onConfirmSite?: (confirmed: boolean) => void;
    onStartIdeation?: () => void;
    onNoWebsite?: () => void;
  }
): ReactNode {
  switch (message.kind) {
    case 'check-url': {
      return renderOnboardingCheckUrlPart(message, {
        onNoWebsite: opts?.onNoWebsite,
      });
    }
    case 'text': {
      const part: OnboardingMessagePart = { type: 'text', text: message.text };
      return renderOnboardingTextPart(part, {
        isFirstMessage: message.first ?? false,
        index: 0,
        messageId: message.id,
        role: message.role,
      });
    }
    case 'status': {
      const variant =
        message.status === 'loading'
          ? 'loading-dots'
          : message.status === 'error'
            ? 'text-blink'
            : 'text-shimmer';
      return <Loader key={message.id} variant={variant} text={message.label} />;
    }
    case 'confirm-site': {
      // Placeholder: the consuming app wires buttons to opts.onConfirmSite
      return (
        <div key={message.id} className="mt-2 ml-11 text-sm">
          <div className="text-foreground/90">{message.summary}</div>
          <div className="mt-2 flex gap-2">
            <button
              type="button"
              className="bg-primary text-primary-foreground rounded px-3 py-1 text-sm"
              onClick={() => opts?.onConfirmSite?.(true)}
            >
              That’s right
            </button>
            <button
              type="button"
              className="border-border text-foreground rounded border px-3 py-1 text-sm"
              onClick={() => opts?.onConfirmSite?.(false)}
            >
              Not my site
            </button>
          </div>
        </div>
      );
    }
    case 'cta-start-ideation': {
      return (
        <div key={message.id} className="mt-4 ml-11">
          <button
            type="button"
            className="bg-primary text-primary-foreground rounded px-4 py-2 text-sm"
            onClick={() => opts?.onStartIdeation?.()}
          >
            Start Ideating
          </button>
        </div>
      );
    }
    default:
      return null;
  }
}
