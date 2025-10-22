import { Button } from '@aery/ui/components/button';
import { Card } from '@aery/ui/components/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@aery/ui/components/dialog';
import { cn } from '@aery/ui/lib/utils';
import { CheckCircle2, Clock, Loader2, XCircle } from 'lucide-react';
import { MorphingText } from '@/components/splash/morphing-text';
import { SparklesText } from '@/components/splash/sparkles-text';
import { TestModeBadge } from '@/feature/onboarding/components/test-mode-badge';

const morphingTexts = [
  'Drafting questions',
  'Tailoring quiz logic',
  'Polishing copy',
  'Mapping outcomes',
];

type TaskDisplayState = 'idle' | 'working' | 'complete' | 'error';

type OnboardingLoadingScreenProps = {
  researchDisplayState: TaskDisplayState;
  metadataDisplayState: TaskDisplayState;
  quizDisplayState: TaskDisplayState;
  hasError: boolean;
  completionVisible: boolean;
  onCompletionVisibleChange: (open: boolean) => void;
  onReturnToChat: () => void;
  onSeeQuiz: () => void;
  onEditQuiz: () => void;
  quizReady: boolean;
  testMode?: boolean;
};

export function OnboardingLoadingScreen({
  researchDisplayState,
  metadataDisplayState,
  quizDisplayState,
  hasError,
  completionVisible,
  onCompletionVisibleChange,
  onReturnToChat,
  onSeeQuiz,
  onEditQuiz,
  quizReady,
  testMode = false,
}: OnboardingLoadingScreenProps) {
  return (
    <div className="from-background via-background to-background relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-gradient-to-b">
      {testMode && <TestModeBadge />}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(56,189,248,0.08),_transparent_60%)]" />
      <div className="relative z-10 flex flex-col items-center gap-12 px-6 text-center">
        <SparklesText className="text-4xl font-semibold md:text-6xl">
          Creating something awesome…
        </SparklesText>
        <MorphingText className="text-muted-foreground text-lg" texts={morphingTexts} />

        <div className="w-full max-w-xl space-y-4">
          <StatusCard
            label="Researching your business"
            state={researchDisplayState}
            completeCopy="Business research complete"
            workingCopy="Gathering market insight"
            idleCopy="Waiting for approval"
          />
          <StatusCard
            label="Brainstorming quiz concepts"
            state={metadataDisplayState}
            completeCopy="Quiz concept ready"
            workingCopy="Cooking up some ideas"
            idleCopy="Waiting for research to complete"
          />
          <StatusCard
            label="Generating your quiz"
            state={quizDisplayState}
            completeCopy="Quiz ready"
            workingCopy="Drafting quiz flow"
            idleCopy="Standing by until concepts are ready"
          />
        </div>

        {hasError ? (
          <Card className="border-destructive/40 bg-destructive/10 text-destructive px-6 py-5 text-left shadow-sm">
            <p className="font-medium">We hit a snag.</p>
            <p className="mt-2 text-sm">
              Something went wrong while preparing your onboarding quiz. Please head back to the
              chat and try again.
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
              Your quiz is ready. Go try out your quiz or edit it to your liking.
            </DialogDescription>
          </DialogHeader>
          <div className="mt-6 flex flex-col gap-3">
            <Button size="lg" onClick={onSeeQuiz} disabled={!quizReady}>
              See my quiz
            </Button>
            <Button size="lg" variant="secondary" onClick={onEditQuiz} disabled={!quizReady}>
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
  state: TaskDisplayState;
  completeCopy: string;
  workingCopy: string;
  idleCopy?: string;
};

function StatusCard({ label, state, completeCopy, workingCopy, idleCopy }: StatusCardProps) {
  const icon =
    state === 'complete' ? (
      <CheckCircle2 className="h-5 w-5 text-emerald-500" />
    ) : state === 'error' ? (
      <XCircle className="text-destructive h-5 w-5" />
    ) : state === 'idle' ? (
      <Clock className="text-muted-foreground h-5 w-5" />
    ) : (
      <Loader2 className="text-primary h-5 w-5 animate-spin" />
    );

  const copy =
    state === 'complete'
      ? completeCopy
      : state === 'error'
        ? 'Please retry from the chat.'
        : state === 'idle' && idleCopy
          ? idleCopy
          : workingCopy;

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
