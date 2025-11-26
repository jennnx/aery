import { Button } from '@aery/ui/components/button';
import type { PromptInputHandle } from '@aery/ui/components/prompt-input';
import {
  PromptInput,
  PromptInputAction,
  PromptInputActions,
  PromptInputTextarea,
} from '@aery/ui/components/prompt-input';
import { ArrowUp } from 'lucide-react';
import type { KeyboardEventHandler, Ref } from 'react';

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
      maxHeight={280}
    >
      <PromptInputTextarea
        disabled={disabled}
        aria-disabled={disabled}
        onKeyDown={onKeyDown}
        placeholder="Type a message..."
      />
      <PromptInputActions className="justify-end p-2">
        <PromptInputAction tooltip="Send Message" side="top">
          <Button
            size="icon"
            variant="default"
            className="h-8 w-8 rounded-full shadow-sm transition-all hover:scale-105 active:scale-95"
            type="button"
            onClick={() => onSubmit?.()}
            disabled={disabled || !value.trim()}
          >
            <ArrowUp className="h-4 w-4" />
          </Button>
        </PromptInputAction>
      </PromptInputActions>
    </PromptInput>
  );
}
