import { Button } from "@aery/ui/components/button";
import { ChevronLeft, ChevronRight } from "lucide-react";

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
    <div className="flex items-center justify-between px-6 pb-12 pt-4 max-w-md mx-auto w-full">
      <Button
        variant="ghost"
        size="sm"
        onClick={onBack}
        disabled={!canGoBack}
        className="text-gray-600 hover:text-gray-900 disabled:opacity-50"
      >
        <ChevronLeft className="w-4 h-4 mr-1" />
        Back
      </Button>

      <div className="flex-1 px-4">
        <div className="hidden sm:block text-[11px] text-gray-500 text-center mb-2">
          {stepLabel}
        </div>
        <div
          className="w-full bg-gray-200 rounded-full h-[2px]"
          role="progressbar"
          aria-label={stepLabel}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progressPercent)}
        >
          <div
            className="bg-gray-900 h-[2px] rounded-full transition-all duration-500 ease-out"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {isFinalStep ? (
        <Button
          size="sm"
          onClick={onSubmit}
          disabled={isSubmitting}
          className="bg-green-600 hover:bg-green-700 text-white px-6 disabled:bg-green-400 disabled:cursor-not-allowed"
        >
          {isSubmitting ? (
            <>
              <span
                className="inline-block h-4 w-4 rounded-full border border-white/60 border-t-white animate-spin"
                aria-hidden
              />
              Creating…
            </>
          ) : (
            "Create Quiz"
          )}
        </Button>
      ) : (
        <Button
          size="sm"
          onClick={onContinue}
          disabled={!canContinue}
          className="bg-gray-900 hover:bg-gray-800 text-white px-4 disabled:bg-gray-300 disabled:cursor-not-allowed"
        >
          Continue
          <ChevronRight className="w-4 h-4 ml-1" />
        </Button>
      )}
    </div>
  );
}
