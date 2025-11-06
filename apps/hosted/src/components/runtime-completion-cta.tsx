import { ArrowRight } from 'lucide-react';

type RuntimeCompletionCtaProps = {
  onShowComplete: () => void;
};

export function RuntimeCompletionCta({ onShowComplete }: RuntimeCompletionCtaProps) {
  return (
    <div className="px-1 py-2 sm:px-2">
      <button
        type="button"
        onClick={onShowComplete}
        className="flex w-full items-center justify-between rounded-[var(--chat-radius-message)] border border-[var(--border)] bg-[color-mix(in_oklab,var(--background)_98%,white_2%)] px-4 py-3 text-[calc(0.95rem_*_var(--quiz-font-scale,1))] font-medium text-foreground transition-colors hover:bg-[color-mix(in_oklab,var(--primary)_14%,var(--background)_86%)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]"
      >
        <span>See results</span>
        <ArrowRight className="ml-2 h-4 w-4" />
      </button>
    </div>
  );
}
