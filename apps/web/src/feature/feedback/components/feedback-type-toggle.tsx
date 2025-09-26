import type { FeedbackType } from '@/feature/feedback/types';

type FeedbackTypeToggleProps = {
  value: FeedbackType;
  onChange: (next: FeedbackType) => void;
};

export default function FeedbackTypeToggle({
  value,
  onChange,
}: FeedbackTypeToggleProps) {
  const pillClass = (active: boolean) =>
    `inline-flex items-center rounded-full border px-3 py-1 text-sm ${
      active
        ? 'bg-primary text-primary-foreground border-transparent'
        : 'border-input hover:bg-accent hover:text-accent-foreground'
    }`;

  return (
    <div className="flex items-center justify-center gap-2">
      <button
        type="button"
        className={pillClass(value === 'bug')}
        onClick={() => onChange('bug')}
      >
        Report a bug
      </button>
      <button
        type="button"
        className={pillClass(value === 'feature')}
        onClick={() => onChange('feature')}
      >
        Request a feature
      </button>
      <button
        type="button"
        className={pillClass(value === 'other')}
        onClick={() => onChange('other')}
      >
        Other
      </button>
    </div>
  );
}
