import type { Answer, QuestionRelease } from '@aery/types';

export function formatAnswerForHistory(question: QuestionRelease, answer: Answer | null) {
  if (answer === null) {
    return <span className="text-foreground/60 italic">Skipped</span>;
  }

  if (question.type === 'single') {
    if (typeof answer === 'object' && !Array.isArray(answer) && 'source' in answer) {
      if (answer.source === 'custom') return <span>{answer.text}</span>;
      const option = question.options.find(
        (opt: { id: string; label: string }) => opt.id === answer.optionId
      );
      return <span>{option ? option.label : 'Selected option'}</span>;
    }
    return <span>{String(answer)}</span>;
  }

  if (question.type === 'multi') {
    if (!Array.isArray(answer)) return <span>{String(answer)}</span>;
    if (answer.length === 0)
      return <span className="text-foreground/60 italic">Nothing selected</span>;
    return (
      <div className="space-y-1">
        {answer.map((entry, idx) => {
          // Normalize option id: if entry is a string, use that string; otherwise use entry.optionId
          const normalizedOptionId =
            typeof entry === 'string'
              ? entry
              : typeof entry === 'object' && entry && 'optionId' in entry
                ? entry.optionId
                : undefined;

          // Check if this is a custom entry
          if (
            typeof entry === 'object' &&
            entry !== null &&
            'source' in entry &&
            entry.source === 'custom' &&
            'text' in entry
          ) {
            return (
              // biome-ignore lint/suspicious/noArrayIndexKey: custom entries don't have stable IDs
              <div key={`custom-${idx}`} className="flex items-center gap-2">
                <span className="bg-[var(--chat-accent-foreground)] h-1.5 w-1.5 rounded-full" />
                <span>{entry.text}</span>
              </div>
            );
          }

          const opt = normalizedOptionId
            ? question.options.find(
                (o: { id: string; label: string }) => o.id === normalizedOptionId
              )
            : undefined;
          const key = normalizedOptionId ?? `custom-${idx}`;
          return (
            <div key={key} className="flex items-center gap-2">
              <span className="bg-[var(--chat-accent-foreground)] h-1.5 w-1.5 rounded-full" />
              <span>{opt ? opt.label : 'Selected option'}</span>
            </div>
          );
        })}
      </div>
    );
  }

  return <span>{String(answer)}</span>;
}
