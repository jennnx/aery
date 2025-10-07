import { useEffect, useMemo, useRef, useState } from 'react';
import { Input } from '@aery/ui/components/input';
import type { Question } from '@aery/types';
import { useQuizDraftStore } from '@/feature/quizzes/editor/hooks/use-quiz-draft-store';

type QuestionPromptProps = {
  question: Question;
};

export function QuestionPrompt({ question }: QuestionPromptProps) {
  const updatePrompt = useQuizDraftStore(s => s.updatePrompt);

  const initialValue = useMemo(
    () => (question.prompt?.trim() ?? '') || 'Untitled question',
    [question.prompt]
  );

  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(initialValue);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setValue(initialValue);
  }, [initialValue]);

  useEffect(() => {
    if (editing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [editing]);

  const commit = () => {
    const next = value.trim();
    if (next !== question.prompt) {
      updatePrompt(question.id, next);
    }
    setEditing(false);
  };

  const cancel = () => {
    setValue(initialValue);
    setEditing(false);
  };

  if (!editing) {
    return (
      <div
        className="hover:bg-muted hover:ring-muted-foreground/30 focus:ring-muted-foreground/30 relative flex min-h-[44px] items-center rounded-lg p-4 ring-1 ring-transparent hover:cursor-pointer hover:ring-inset focus:outline-none focus:ring-inset"
        onClick={() => setEditing(true)}
        role="button"
        aria-label="Edit question title"
        tabIndex={0}
        onKeyDown={e => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setEditing(true);
          }
        }}
      >
        <div className="flex w-full items-center gap-1">
          <span className="text-lg leading-snug font-medium break-words">
            {initialValue}
          </span>
          {question.required && (
            <span className="ml-1 text-red-500" aria-hidden>
              *
            </span>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-[44px] flex-col items-center">
      <Input
        ref={inputRef}
        value={value}
        onChange={e => setValue(e.target.value)}
        onBlur={cancel}
        onKeyDown={e => {
          if (e.key === 'Enter') {
            e.preventDefault();
            commit();
          } else if (e.key === 'Escape') {
            e.preventDefault();
            cancel();
          }
        }}
        placeholder="Untitled question"
        className="!border-muted-foreground/30 h-11 w-full !border-1 px-4 py-7 !text-lg font-medium !ring-0"
      />
      <div className="text-muted-foreground pointer-events-none self-end pt-1 text-sm">
        Press Enter to save
      </div>
    </div>
  );
}
