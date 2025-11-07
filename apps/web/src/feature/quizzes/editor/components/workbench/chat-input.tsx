import { Button } from '@aery/ui/components/button';
import { Field } from '@aery/ui/components/field';
import { Textarea } from '@aery/ui/components/textarea';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@aery/ui/components/tooltip';
import { Wand2 } from 'lucide-react';
import { forwardRef, type KeyboardEvent, useState } from 'react';

type ChatInputProps = {
  onSend: (message: string) => void;
  disabled?: boolean;
  blocked?: boolean;
  blockedMessage?: string;
};

export const ChatInput = forwardRef<HTMLTextAreaElement, ChatInputProps>(
  ({ onSend, disabled, blocked, blockedMessage }, ref) => {
    const [value, setValue] = useState('');

    const handleSend = () => {
      if (value.trim() && !disabled && !blocked) {
        onSend(value.trim());
        setValue('');
      }
    };

    const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        handleSend();
      }
    };

    // Fixed token cost for tool-based context fetching
    const tokenCost = 3;
    const isDisabled = !value.trim() || disabled || blocked;
    const tooltipMessage =
      blocked && blockedMessage ? blockedMessage : `Consumes ${tokenCost} credits`;

    return (
      <div className="relative">
        <Field>
          <Textarea
            rows={3}
            className="no-scrollbar resize-none pr-10"
            ref={ref}
            value={value}
            onChange={e => setValue(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={disabled || blocked}
          />
        </Field>
        <TooltipProvider>
          <Tooltip delayDuration={300}>
            <TooltipTrigger asChild={true}>
              <Button
                variant="default"
                className="absolute right-2 bottom-2 h-8 rounded-md px-3"
                onClick={handleSend}
                disabled={isDisabled}
              >
                <span className="flex items-center gap-1 text-sm font-medium">
                  <Wand2 className="h-3 w-3" /> {tokenCost}
                </span>
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <p>{tooltipMessage}</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>
    );
  }
);

ChatInput.displayName = 'ChatInput';
