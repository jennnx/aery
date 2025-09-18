import { Button } from '@aery/ui/components/button';
import {
  PromptInput,
  PromptInputActions,
  PromptInputAction,
  PromptInputTextarea,
} from '@aery/ui/components/prompt-input';
import { ArrowUp } from 'lucide-react';
import type { Ref } from 'react';

import type { PromptInputHandle } from '@aery/ui/components/prompt-input';

type NewQuizInputProps = {
  onSubmit?: () => void;
  ref?: Ref<PromptInputHandle>;
};

export function NewQuizInput({ onSubmit, ref }: NewQuizInputProps) {
  return (
    <PromptInput ref={ref} className="flex-shrink-0" onSubmit={onSubmit}>
      <PromptInputTextarea />
      <PromptInputActions className="justify-end pt-2">
        <PromptInputAction tooltip="Send Message" side="top">
          <Button
            size="icon"
            variant="default"
            className="rounded-full"
            type="button"
            onClick={() => onSubmit?.()}
          >
            <ArrowUp />
          </Button>
        </PromptInputAction>
      </PromptInputActions>
    </PromptInput>
  );
}
