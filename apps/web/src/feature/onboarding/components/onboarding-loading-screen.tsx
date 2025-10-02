import { SparklesText } from '@/components/splash/sparkles-text';
import { MorphingText } from '@/components/splash/morphing-text';
import { Button } from '@aery/ui/components/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@aery/ui/components/dialog';
import { Card } from '@aery/ui/components/card';
import { cn } from '@aery/ui/lib/utils';
import { Loader2, CheckCircle2, XCircle } from 'lucide-react';
import type { TaskStatus } from '@/feature/onboarding/hooks/use-onboarding-loading';

const morphingTexts = [
  'Drafting questions',
  'Tailoring quiz logic',
  'Polishing copy',
  'Mapping outcomes',
];

type OnboardingLoadingScreenProps = {
  researchStatus: TaskStatus;
  quizStatus: TaskStatus;
  hasError: boolean;
  completionVisible: boolean;
  onCompletionVisibleChange: (open: boolean) => void;
  onReturnToChat: () => void;
  onSeeQuiz: () => void;
  onEditQuiz: () => void;
  quizReady: boolean;
};

export function OnboardingLoadingScreen({
  researchStatus,
  quizStatus,
  hasError,
  completionVisible,
  onCompletionVisibleChange,
  onReturnToChat,
  onSeeQuiz,
  onEditQuiz,
  quizReady,
}: OnboardingLoadingScreenProps) {
  return (
    <div className="from-background via-background to-background relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-gradient-to-b">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(56,189,248,0.08),_transparent_60%)]" />
      <div className="relative z-10 flex flex-col items-center gap-12 px-6 text-center">
        <SparklesText className="text-4xl font-semibold md:text-6xl">
          Creating something awesome…
        </SparklesText>
        <MorphingText
          className="text-muted-foreground text-lg"
          texts={morphingTexts}
        />

        <div className="w-full max-w-xl space-y-4">
          <StatusCard
            label="Researching your business"
            status={researchStatus}
            successCopy="Business research complete"
            pendingCopy="Gathering market insight"
            idleCopy="Waiting for approval"
          />
          <StatusCard
            label="Generating your quiz"
            status={quizStatus}
            successCopy="Quiz ready"
            pendingCopy="Drafting quiz flow"
            idleCopy="Standing by until research wraps"
          />
        </div>

        {hasError ? (
          <Card className="border-destructive/40 bg-destructive/10 text-destructive px-6 py-5 text-left shadow-sm">
            <p className="font-medium">We hit a snag.</p>
            <p className="mt-2 text-sm">
              Something went wrong while preparing your onboarding quiz. Please
              head back to the chat and try again.
            </p>
            <div className="mt-4 flex justify-center">
              <Button variant="outline" onClick={onReturnToChat}>
                Return to chat
              </Button>
            </div>
          </Card>
        ) : null}
      </div>

      <Dialog open={completionVisible} onOpenChange={onCompletionVisibleChange}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>All set!</DialogTitle>
            <DialogDescription>
              Your onboarding quiz is ready. Where would you like to go?
            </DialogDescription>
          </DialogHeader>
          <div className="mt-6 flex flex-col gap-3">
            <Button size="lg" onClick={onSeeQuiz} disabled={!quizReady}>
              See my quiz
            </Button>
            <Button
              size="lg"
              variant="secondary"
              onClick={onEditQuiz}
              disabled={!quizReady}
            >
              Edit my quiz
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

type StatusCardProps = {
  label: string;
  status: TaskStatus;
  successCopy: string;
  pendingCopy: string;
  idleCopy?: string;
};

function StatusCard({
  label,
  status,
  successCopy,
  pendingCopy,
  idleCopy,
}: StatusCardProps) {
  const isDone = status === 'success';
  const isFailed = status === 'failed';

  const icon = isDone ? (
    <CheckCircle2 className="h-5 w-5 text-emerald-500" />
  ) : isFailed ? (
    <XCircle className="text-destructive h-5 w-5" />
  ) : (
    <Loader2
      className={cn(
        'text-primary h-5 w-5',
        status === 'idle' ? undefined : 'animate-spin'
      )}
    />
  );

  const copy = isDone
    ? successCopy
    : isFailed
      ? 'Please retry from the chat.'
      : status === 'idle' && idleCopy
        ? idleCopy
        : pendingCopy;

  return (
    <Card className="border-border/60 bg-background/70 px-4 py-3 text-left shadow-sm">
      <div className="flex items-center gap-3">
        {icon}
        <div className="flex flex-col">
          <span className="font-medium">{label}</span>
          <span className={cn('text-muted-foreground text-sm')}>{copy}</span>
        </div>
      </div>
    </Card>
  );
}
