import { Button } from '@aery/ui/components/button';
import { ChevronLeft, ChevronRight } from 'lucide-react';

type Props = {
  canGoBack: boolean;
  canContinue: boolean;
  onBack: () => void;
  onContinue: () => void;
  onSubmit?: () => void;
  isFinalStep: boolean;
  progressPercent: number;
  stepLabel: string;
  isSubmitting?: boolean;
};

export function BottomNav({
  canGoBack,
  canContinue,
  onBack,
  onContinue,
  onSubmit,
  isFinalStep,
  progressPercent,
  stepLabel,
  isSubmitting = false,
}: Props) {
  return (
    <div className="mx-auto flex w-full max-w-md items-center justify-between px-6 pt-4 pb-12">
      <Button
        variant="ghost"
        size="sm"
        onClick={onBack}
        disabled={!canGoBack}
        className="text-gray-600 hover:text-gray-900 disabled:opacity-50"
      >
        <ChevronLeft className="mr-1 h-4 w-4" />
        Back
      </Button>

      <div className="flex-1 px-4">
        <div className="mb-2 hidden text-center text-[11px] text-gray-500 sm:block">
          {stepLabel}
        </div>
        <div
          className="h-[2px] w-full rounded-full bg-gray-200"
          role="progressbar"
          aria-label={stepLabel}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progressPercent)}
        >
          <div
            className="h-[2px] rounded-full bg-gray-900 transition-all duration-500 ease-out"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {isFinalStep ? (
        <Button
          size="sm"
          onClick={onSubmit}
          disabled={isSubmitting}
          className="bg-green-600 px-6 text-white hover:bg-green-700 disabled:cursor-not-allowed disabled:bg-green-400"
        >
          {isSubmitting ? (
            <>
              <span
                className="inline-block h-4 w-4 animate-spin rounded-full border border-white/60 border-t-white"
                aria-hidden
              />
              Creating…
            </>
          ) : (
            'Create Quiz'
          )}
        </Button>
      ) : (
        <Button
          size="sm"
          onClick={onContinue}
          disabled={!canContinue}
          className="bg-gray-900 px-4 text-white hover:bg-gray-800 disabled:cursor-not-allowed disabled:bg-gray-300"
        >
          Continue
          <ChevronRight className="ml-1 h-4 w-4" />
        </Button>
      )}
    </div>
  );
}
