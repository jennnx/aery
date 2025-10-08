import { Field } from '@aery/ui/components/field';
import { Textarea } from '@aery/ui/components/textarea';
import { Button } from '@aery/ui/components/button';
import { ArrowUp } from 'lucide-react';
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';

type ChatInputProps = {
  onSend: (message: string) => void;
  disabled?: boolean;
};

export function ChatInput({ onSend, disabled }: ChatInputProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [value, setValue] = useState('');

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
      <Button
        variant="default"
        className="absolute right-2 bottom-2 h-8 w-8 rounded-full"
        onClick={handleSend}
        disabled={!value.trim() || disabled}
      >
        <ArrowUp />
      </Button>
    </div>
  );
}
