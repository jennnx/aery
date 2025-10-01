import { Button } from '@aery/ui/components/button';
import type { AssistantCheckUrlMessage } from '../types';

export function renderOnboardingCheckUrlPart(
  message: AssistantCheckUrlMessage,
  opts?: {
    onNoWebsite?: () => void;
  }
) {
  return (
    <div key={message.id} className="mt-2 ml-11 text-sm">
      <div className="text-foreground/90">
        {message.prompt ??
          'Welcome! What’s your business URL? If you don’t have a business URL, click the button below.'}
      </div>
      <div className="mt-2">
        <Button size="sm" variant="outline" onClick={opts?.onNoWebsite}>
          I don't have a business website
        </Button>
      </div>
    </div>
  );
}
