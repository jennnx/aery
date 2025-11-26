import { Button } from '@aery/ui/components/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@aery/ui/components/dialog';
import { cn } from '@aery/ui/lib/utils';
import { Check, CircleDashed, Sparkles } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { TestModeBadge } from '@/feature/onboarding/components/test-mode-badge';

const STAGE_MESSAGES = [
  'Analyzing your business',
  'Crafting quiz questions',
  'Designing user experience',
  'Adding finishing touches',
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
  // Cycle through stage messages for dynamic feel
  const [messageIndex, setMessageIndex] = useState(0);

  useEffect(() => {
    if (hasError) return;
    const interval = setInterval(() => {
      setMessageIndex(prev => (prev + 1) % STAGE_MESSAGES.length);
    }, 3000);
    return () => clearInterval(interval);
  }, [hasError]);

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden">
      {/* Atmospheric Background */}
      <LoadingBackground />

      {/* Test Mode Badge */}
      {testMode && <TestModeBadge />}

      {/* Main Content */}
      <motion.div
        className="relative z-10 flex w-full max-w-xl flex-col items-center px-6"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      >
        {/* Animated Icon */}
        <motion.div
          className="mb-8 flex h-20 w-20 items-center justify-center rounded-full bg-primary/10"
          animate={{
            scale: [1, 1.05, 1],
          }}
          transition={{
            duration: 2,
            repeat: Number.POSITIVE_INFINITY,
            ease: 'easeInOut',
          }}
        >
          <Sparkles className="h-10 w-10 text-primary" />
        </motion.div>

        {/* Dynamic Headline */}
        <div className="mb-2 text-center">
          <h1 className="text-2xl font-medium tracking-tight text-foreground sm:text-3xl">
            {hasError ? 'Something went wrong' : 'Creating your quiz'}
          </h1>
        </div>

        {/* Cycling Status Message */}
        <div className="mb-10 h-6 overflow-hidden">
          <AnimatePresence mode="wait">
            <motion.p
              key={hasError ? 'error' : messageIndex}
              className="text-center text-muted-foreground"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.3 }}
            >
              {hasError ? "We'll get this sorted out" : STAGE_MESSAGES[messageIndex]}
            </motion.p>
          </AnimatePresence>
        </div>

        {/* Progress Steps */}
        <div className="w-full space-y-3">
          <ProgressStep
            label="Business research"
            state={researchDisplayState}
            description={getStepDescription(researchDisplayState, 'research')}
            index={0}
          />
          <ProgressStep
            label="Quiz concepts"
            state={metadataDisplayState}
            description={getStepDescription(metadataDisplayState, 'concepts')}
            index={1}
          />
          <ProgressStep
            label="Quiz generation"
            state={quizDisplayState}
            description={getStepDescription(quizDisplayState, 'generation')}
            index={2}
          />
        </div>

        {/* Error State */}
        <AnimatePresence>
          {hasError && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="mt-8 w-full"
            >
              <div className="rounded-xl border border-destructive/20 bg-destructive/5 p-5 text-center">
                <p className="text-sm text-destructive">
                  We encountered an issue while creating your quiz. Please head back and try again.
                </p>
                <Button variant="outline" className="mt-4" onClick={onReturnToChat}>
                  Return to chat
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Overall Progress Bar */}
        <motion.div
          className="mt-10 w-full"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
        >
          <OverallProgressBar
            research={researchDisplayState}
            metadata={metadataDisplayState}
            quiz={quizDisplayState}
          />
        </motion.div>
      </motion.div>

      {/* Completion Dialog */}
      <Dialog open={completionVisible && !hasError} onOpenChange={onCompletionVisibleChange}>
        <DialogContent className="max-w-md border-border/60 shadow-xl">
          <DialogHeader className="text-center sm:text-center">
            <motion.div
              className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-secondary/20"
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 200, damping: 15, delay: 0.1 }}
            >
              <Check className="h-8 w-8 text-secondary" />
            </motion.div>
            <DialogTitle className="text-xl font-medium">Your quiz is ready!</DialogTitle>
            <DialogDescription className="text-muted-foreground">
              We&apos;ve crafted a personalized quiz based on your business. Take a look!
            </DialogDescription>
          </DialogHeader>
          <div className="mt-6 flex flex-col gap-3">
            <Button
              size="lg"
              onClick={onSeeQuiz}
              disabled={!quizReady}
              className="shadow-sm transition-all hover:shadow-md"
            >
              Preview my quiz
            </Button>
            <Button
              size="lg"
              variant="ghost"
              onClick={onEditQuiz}
              disabled={!quizReady}
              className="text-muted-foreground hover:text-foreground"
            >
              Edit quiz settings
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// Helper to get step description based on state
function getStepDescription(state: TaskDisplayState, type: 'research' | 'concepts' | 'generation') {
  if (state === 'complete') {
    return type === 'research'
      ? 'Insights gathered'
      : type === 'concepts'
        ? 'Ideas ready'
        : 'Quiz created';
  }
  if (state === 'working') {
    return type === 'research'
      ? 'Gathering insights...'
      : type === 'concepts'
        ? 'Brainstorming ideas...'
        : 'Building your quiz...';
  }
  if (state === 'error') {
    return 'Failed';
  }
  return 'Waiting...';
}

// Background Component
function LoadingBackground() {
  return (
    <>
      {/* Base gradient */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-background via-background to-muted/30" />

      {/* Animated gradient orbs */}
      <motion.div
        className="pointer-events-none absolute left-1/4 top-1/4 h-[600px] w-[600px] rounded-full bg-primary/[0.04] blur-3xl"
        animate={{
          x: [0, 50, 0],
          y: [0, 30, 0],
          scale: [1, 1.1, 1],
        }}
        transition={{
          duration: 15,
          repeat: Number.POSITIVE_INFINITY,
          ease: 'easeInOut',
        }}
      />
      <motion.div
        className="pointer-events-none absolute right-1/4 bottom-1/4 h-[500px] w-[500px] rounded-full bg-secondary/[0.03] blur-3xl"
        animate={{
          x: [0, -40, 0],
          y: [0, -20, 0],
          scale: [1, 1.05, 1],
        }}
        transition={{
          duration: 12,
          repeat: Number.POSITIVE_INFINITY,
          ease: 'easeInOut',
          delay: 2,
        }}
      />

      {/* Subtle radial highlight at center */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_50%_50%_at_50%_50%,_oklch(0.95_0.02_280_/_0.1),_transparent)]" />
    </>
  );
}

// Progress Step Component
type ProgressStepProps = {
  label: string;
  state: TaskDisplayState;
  description: string;
  index: number;
};

function ProgressStep({ label, state, description, index }: ProgressStepProps) {
  return (
    <motion.div
      className={cn(
        'flex items-center gap-4 rounded-xl border p-4 transition-all duration-300',
        state === 'complete'
          ? 'border-secondary/30 bg-secondary/5'
          : state === 'working'
            ? 'border-primary/30 bg-primary/5'
            : state === 'error'
              ? 'border-destructive/30 bg-destructive/5'
              : 'border-border/40 bg-background/50'
      )}
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.1, duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
    >
      {/* Status Icon */}
      <div className="flex-shrink-0">
        <StepIcon state={state} />
      </div>

      {/* Content */}
      <div className="min-w-0 flex-1">
        <p
          className={cn(
            'text-sm font-medium',
            state === 'complete'
              ? 'text-secondary'
              : state === 'working'
                ? 'text-foreground'
                : state === 'error'
                  ? 'text-destructive'
                  : 'text-muted-foreground'
          )}
        >
          {label}
        </p>
        <p className="text-xs text-muted-foreground">{description}</p>
      </div>
    </motion.div>
  );
}

// Step Icon Component
function StepIcon({ state }: { state: TaskDisplayState }) {
  if (state === 'complete') {
    return (
      <motion.div
        className="flex h-8 w-8 items-center justify-center rounded-full bg-secondary/20"
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ type: 'spring', stiffness: 300, damping: 15 }}
      >
        <Check className="h-4 w-4 text-secondary" />
      </motion.div>
    );
  }

  if (state === 'working') {
    return (
      <div className="relative flex h-8 w-8 items-center justify-center">
        {/* Pulsing ring */}
        <motion.div
          className="absolute inset-0 rounded-full bg-primary/20"
          animate={{ scale: [1, 1.3, 1], opacity: [0.5, 0, 0.5] }}
          transition={{ duration: 1.5, repeat: Number.POSITIVE_INFINITY }}
        />
        {/* Spinning indicator */}
        <motion.div
          className="h-8 w-8 rounded-full border-2 border-primary/30 border-t-primary"
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Number.POSITIVE_INFINITY, ease: 'linear' }}
        />
      </div>
    );
  }

  if (state === 'error') {
    return (
      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-destructive/20">
        <span className="text-xs font-medium text-destructive">!</span>
      </div>
    );
  }

  // Idle state
  return (
    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-muted/50">
      <CircleDashed className="h-4 w-4 text-muted-foreground/60" />
    </div>
  );
}

// Overall Progress Bar Component
function OverallProgressBar({
  research,
  metadata,
  quiz,
}: {
  research: TaskDisplayState;
  metadata: TaskDisplayState;
  quiz: TaskDisplayState;
}) {
  const getProgress = () => {
    let progress = 0;
    if (research === 'working') progress = 15;
    if (research === 'complete') progress = 33;
    if (metadata === 'working') progress = 45;
    if (metadata === 'complete') progress = 66;
    if (quiz === 'working') progress = 80;
    if (quiz === 'complete') progress = 100;
    return progress;
  };

  const progress = getProgress();

  return (
    <div className="w-full">
      <div className="mb-2 flex items-center justify-between text-xs text-muted-foreground">
        <span>Overall progress</span>
        <span>{progress}%</span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted/50">
        <motion.div
          className="h-full rounded-full bg-gradient-to-r from-primary to-secondary"
          initial={{ width: 0 }}
          animate={{ width: `${progress}%` }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        />
      </div>
    </div>
  );
}
