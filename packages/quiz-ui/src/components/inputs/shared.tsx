import { Button } from '@aery/ui/components/button';
import { ChatInput } from '@aery/ui/components/chat-input';
import { cn } from '@aery/ui/lib/utils';
import type * as React from 'react';

/**
 * Shared container for input fields (Text, Number, Email, Custom "Other" option)
 */
export function InputContainer({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        'relative flex items-center rounded-xl border border-border bg-background shadow-sm transition-all focus-within:border-primary focus-within:ring-1 focus-within:ring-primary',
        className
      )}
    >
      {children}
    </div>
  );
}

/**
 * Shared styling for the native text input
 */
export function NativeTextInput(props: React.ComponentProps<typeof ChatInput>) {
  return (
    <ChatInput
      {...props}
      className={cn(
        'min-h-[2.75rem] w-full border-0 bg-transparent px-4 py-2.5 text-base placeholder:text-muted-foreground/60 focus-visible:ring-0 focus-visible:ring-offset-0',
        props.className
      )}
    />
  );
}

/**
 * Shared footer for inputs (Continue button, Skip button, etc.)
 */
export function InputFooter({
  onSkip,
  onSubmit,
  canSkip,
  canSubmit,
  isLastQuestion,
  disabled,
  className,
}: {
  onSkip?: () => void;
  onSubmit?: () => void;
  canSkip: boolean;
  canSubmit: boolean;
  isLastQuestion?: boolean;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <div className={cn('flex items-center justify-between pt-4', className)}>
      {canSkip ? (
        <Button
          variant="ghost"
          size="sm"
          onClick={onSkip}
          disabled={disabled}
          className="text-muted-foreground hover:text-foreground"
        >
          Skip
        </Button>
      ) : (
        <div />
      )}

      {onSubmit && (
        <Button
          onClick={onSubmit}
          disabled={!canSubmit || disabled}
          size="lg"
          className="min-w-[120px] rounded-full px-8 font-semibold transition-all hover:scale-105 active:scale-95"
        >
          {isLastQuestion ? 'Finish' : 'OK'}
          <span className="ml-2">↵</span>
        </Button>
      )}
    </div>
  );
}
