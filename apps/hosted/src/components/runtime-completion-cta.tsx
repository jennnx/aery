import { Button } from '@aery/ui/components/button';
import { ArrowRight, ChevronLeft } from 'lucide-react';

type RuntimeCompletionCtaProps = {
  onShowComplete: () => void;
  onBack?: () => void;
};

export function RuntimeCompletionCta({ onShowComplete, onBack }: RuntimeCompletionCtaProps) {
  return (
    <div className="flex min-h-full w-full flex-col justify-center px-4 py-8 sm:px-8">
      {/* Back Button Positioned similarly to QuestionCard */}
      {onBack && (
        <div className="fixed left-0 top-16 z-10 w-full px-4 sm:px-8 pointer-events-none">
          <div className="mx-auto flex w-full max-w-3xl justify-between pointer-events-auto">
            <Button
              variant="ghost"
              size="icon"
              onClick={onBack}
              className="h-10 w-10 rounded-full border border-transparent bg-background/50 text-muted-foreground backdrop-blur-sm hover:border-border hover:bg-background hover:text-foreground"
              aria-label="Back to quiz"
            >
              <ChevronLeft className="h-6 w-6" />
            </Button>
          </div>
        </div>
      )}

      <div className="mx-auto flex w-full max-w-xl flex-col items-center gap-10 text-center sm:gap-14">
        <div className="space-y-6">
          <h1 className="text-3xl font-medium sm:text-4xl text-foreground">All done!</h1>
          <p className="text-lg text-muted-foreground text-balance leading-relaxed">
            You've answered all the questions. Ready to see your results?
          </p>
        </div>

        <div className="w-full space-y-4">
          <Button onClick={onShowComplete} className="w-full text-lg h-14 rounded-full" size="lg">
            See results
            <ArrowRight className="ml-2 h-5 w-5" />
          </Button>
        </div>
      </div>
    </div>
  );
}
