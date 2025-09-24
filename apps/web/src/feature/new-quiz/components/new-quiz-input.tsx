import { Button } from '@aery/ui/components/button';
import {
  PromptInput,
  PromptInputActions,
  PromptInputAction,
  PromptInputTextarea,
} from '@aery/ui/components/prompt-input';
import { ArrowUp } from 'lucide-react';
import type { KeyboardEventHandler, Ref } from 'react';

import type { PromptInputHandle } from '@aery/ui/components/prompt-input';

type NewQuizInputProps = {
  value: string;
  disabled?: boolean;
  onValueChange: (value: string) => void;
  onSubmit?: () => void;
  onKeyDown?: KeyboardEventHandler<HTMLTextAreaElement>;
  ref?: Ref<PromptInputHandle>;
};

export function NewQuizInput({
  onSubmit,
  value,
  disabled,
  onValueChange,
  onKeyDown,
  ref,
}: NewQuizInputProps) {
  return (
    <PromptInput
      ref={ref}
      className="flex-shrink-0"
      onSubmit={onSubmit}
      value={value}
      onValueChange={onValueChange}
    >
      <PromptInputTextarea
        disabled={disabled}
        aria-disabled={disabled}
        onKeyDown={onKeyDown}
      />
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
