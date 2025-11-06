import type { Answer, QuestionDraft, QuestionRelease } from '@aery/types';

export function formatAnswerForHistory(
  question: QuestionDraft | QuestionRelease,
  answer: Answer | null
) {
  if (answer === null) {
    return <span className="text-[var(--chat-accent-foreground)]/80 italic">Skipped</span>;
  }

  if (question.type === 'single') {
    if (typeof answer === 'number' || typeof answer === 'string') {
      return <span className="text-[var(--chat-accent-foreground)]">{String(answer)}</span>;
    }
    if (Array.isArray(answer)) {
      return (
        <span className="text-[var(--chat-accent-foreground)]">
          {answer.map(entry => ('text' in entry ? entry.text : entry.optionId)).join(', ')}
        </span>
      );
    }
    if ('source' in answer) {
      if (answer.source === 'custom') {
        return <span className="text-[var(--chat-accent-foreground)]">{answer.text}</span>;
      }
      const option = question.options.find(opt => opt.id === answer.optionId);
      return (
        <span className="text-[var(--chat-accent-foreground)]">
          {option ? option.label : 'Selected option'}
        </span>
      );
    }
  }

  if (question.type === 'multi') {
    if (!Array.isArray(answer))
      return <span className="text-[var(--chat-accent-foreground)]">{String(answer ?? '')}</span>;
    if (answer.length === 0)
      return (
        <span className="text-[var(--chat-accent-foreground)]/80 italic">Nothing selected</span>
      );
    return (
      <div className="space-y-1">
        {answer.map((entry, idx) => {
          if (entry.source === 'custom') {
            return (
              <div key={`${question.id}-custom-${idx}`} className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--chat-accent-foreground)]/80" />
                <span className="text-[var(--chat-accent-foreground)]">{entry.text}</span>
              </div>
            );
          }
          const opt = question.options.find(o => o.id === entry.optionId);
          return (
            <div key={entry.optionId} className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--chat-accent-foreground)]/80" />
              <span className="text-[var(--chat-accent-foreground)]">
                {opt ? opt.label : 'Selected option'}
              </span>
            </div>
          );
        })}
      </div>
    );
  }

  if (question.type === 'likert' || question.type === 'number') {
    return <span className="text-[var(--chat-accent-foreground)]">{String(answer)}</span>;
  }

  if (question.type === 'text') {
    return <span className="text-[var(--chat-accent-foreground)]">{String(answer)}</span>;
  }

  return <span className="text-[var(--chat-accent-foreground)]">{String(answer)}</span>;
}
