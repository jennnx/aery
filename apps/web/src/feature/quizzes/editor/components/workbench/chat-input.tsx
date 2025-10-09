import { Button } from '@aery/ui/components/button.tsx';
import { Field } from '@aery/ui/components/field.tsx';
import { Textarea } from '@aery/ui/components/textarea.tsx';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@aery/ui/components/tooltip.tsx';
import { Wand2 } from 'lucide-react';
import { type KeyboardEvent, useEffect, useRef, useState } from 'react';
import { useContextScope } from '../../hooks/use-context-scope';

type ChatInputProps = {
  onSend: (message: string) => void;
  disabled?: boolean;
};

export function ChatInput({ onSend, disabled }: ChatInputProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [value, setValue] = useState('');
  const contextScope = useContextScope(s => s.contextScope);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.focus();
    }
  }, []);

  const handleSend = () => {
    if (value.trim() && !disabled) {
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

  // Determine token cost based on context scope
  const tokenCost = contextScope === 'current' ? 1 : 3;

  return (
    <div className="relative">
      <Field>
        <Textarea
          rows={3}
          className="no-scrollbar resize-none pr-10"
          ref={textareaRef}
          value={value}
          onChange={e => setValue(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={disabled}
        />
      </Field>
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild={true}>
            <Button
              variant="default"
              className="absolute right-2 bottom-2 h-8 rounded-md px-3"
              onClick={handleSend}
              disabled={!value.trim() || disabled}
            >
              <span className="flex items-center gap-1 text-sm font-medium">
                <Wand2 className="h-3 w-3" /> {tokenCost}
              </span>
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            <p>
              Consumes {tokenCost} credit{tokenCost !== 1 ? 's' : ''}
            </p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    </div>
  );
}
