import { cn } from '@aery/ui/lib/utils';
import { AnimatePresence, motion } from 'motion/react';
import { useCallback, useEffect, useReducer } from 'react';
import { TestModeBadge } from '@/feature/onboarding/components/test-mode-badge';
import { useTypewriter } from '@/hooks/use-typewriter';

const WELCOME_TEXT_1 = 'Welcome to Aery';
const WELCOME_TEXT_2 = "Let's create something great together.";

type Stage = 'hidden' | 'peek' | 'pause' | 'reveal';

type MachineState = {
  stage: Stage;
  showType1: boolean;
  showType2: boolean;
  typed1Done: boolean;
  showButton: boolean;
  startTransition: boolean;
};

type MachineAction =
  | { type: 'SET_STAGE'; stage: Stage }
  | { type: 'SHOW_TYPE1' }
  | { type: 'SHOW_TYPE2' }
  | { type: 'TYPED1_DONE' }
  | { type: 'SHOW_BUTTON' }
  | { type: 'START_TRANSITION' }
  | { type: 'RESET' };

const initialMachineState: MachineState = {
  stage: 'hidden',
  showType1: false,
  showType2: false,
  typed1Done: false,
  showButton: false,
  startTransition: false,
};

function reducer(state: MachineState, action: MachineAction): MachineState {
  switch (action.type) {
    case 'SET_STAGE':
      return { ...state, stage: action.stage };
    case 'SHOW_TYPE1':
      return { ...state, showType1: true };
    case 'SHOW_TYPE2':
      return { ...state, showType2: true };
    case 'TYPED1_DONE':
      return { ...state, typed1Done: true };
    case 'SHOW_BUTTON':
      return { ...state, showButton: true };
    case 'START_TRANSITION':
      return { ...state, startTransition: true };
    case 'RESET':
      return initialMachineState;
    default:
      return state;
  }
}

type OnboardingWelcomeSplashProps = {
  onStart: () => void;
  testMode?: boolean;
};

export function OnboardingWelcomeSplash({ onStart, testMode }: OnboardingWelcomeSplashProps) {
  const [machine, dispatch] = useReducer(reducer, initialMachineState);

  // Timers for animation and typewriter
  useEffect(() => {
    const timers: Array<ReturnType<typeof setTimeout>> = [];
    // Single source of truth timeline
    const timeline: Array<{ delay: number; action: MachineAction }> = [
      { delay: 800, action: { type: 'SET_STAGE', stage: 'peek' } },
      { delay: 1300, action: { type: 'SET_STAGE', stage: 'pause' } },
      { delay: 2200, action: { type: 'SET_STAGE', stage: 'reveal' } },
      { delay: 2800, action: { type: 'SHOW_TYPE1' } },
      { delay: 4200, action: { type: 'TYPED1_DONE' } },
      { delay: 4600, action: { type: 'SHOW_TYPE2' } },
      { delay: 6400, action: { type: 'SHOW_BUTTON' } },
    ];

    for (const item of timeline) {
      const id = setTimeout(() => dispatch(item.action), item.delay);
      timers.push(id);
    }

    return () => {
      for (const id of timers) clearTimeout(id);
      dispatch({ type: 'RESET' });
    };
  }, []);

  // Animation variants for the cat image
  const variants = {
    hidden: { opacity: 0, y: '50%', scale: 0.9 },
    peek: {
      opacity: 1,
      y: '35%',
      scale: 0.95,
      transition: {
        duration: 0.6,
        ease: [0.22, 1, 0.36, 1] as const,
      },
    },
    pause: {
      opacity: 1,
      y: '38%',
      scale: 0.95,
      transition: {
        duration: 0.3,
        ease: 'easeOut' as const,
      },
    },
    reveal: {
      opacity: 1,
      y: '0%',
      scale: 1,
      transition: {
        duration: 1.2,
        ease: [0.22, 1, 0.36, 1] as const,
      },
    },
  };

  // Cat image logic:
  // - Use smile cat when stage is 'reveal' and before typed1 is done
  // - After typed1 is done, revert to original cat
  let catSrc = '/cat.webp';
  if (machine.stage === 'reveal' && !machine.typed1Done) {
    catSrc = '/cat_smile.webp';
  }

  const handleStart = useCallback(async () => {
    dispatch({ type: 'START_TRANSITION' });
    await new Promise(resolve => setTimeout(resolve, 1200));
    onStart();
  }, [onStart]);

  // Typewriter effects with slightly faster timing for elegance
  const typed1 = useTypewriter(
    WELCOME_TEXT_1,
    machine.showType1,
    Math.floor(900 / WELCOME_TEXT_1.length)
  );
  const typed2 = useTypewriter(
    WELCOME_TEXT_2,
    machine.showType2,
    Math.floor(1200 / WELCOME_TEXT_2.length)
  );

  return (
    <div className="relative flex h-screen flex-col items-center justify-center overflow-hidden">
      {/* Atmospheric Background */}
      <AtmosphericBackground />

      {/* Test Mode Badge */}
      {testMode && <TestModeBadge />}

      {/* Main Content */}
      <motion.div
        className="relative z-10 flex flex-col items-center"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.8, delay: 0.2 }}
      >
        {/* Cat/Logo Container */}
        <div className="relative h-28 w-28 sm:h-32 sm:w-32">
          {/* Cat image with scale-down and fade-out transition */}
          <motion.img
            src={catSrc}
            alt="Aery mascot"
            className="absolute top-0 left-0 h-full w-full object-contain drop-shadow-lg"
            initial="hidden"
            animate={
              machine.startTransition
                ? {
                    scale: 0.6,
                    opacity: 0,
                    y: '0%',
                    filter: 'blur(4px)',
                  }
                : machine.stage
            }
            variants={variants}
            transition={
              machine.startTransition
                ? {
                    scale: { duration: 0.7, ease: [0.22, 1, 0.36, 1] },
                    opacity: { duration: 0.5, delay: 0.3, ease: 'easeOut' },
                    filter: { duration: 0.4, delay: 0.2 },
                  }
                : undefined
            }
          />
          {/* Aery logo with fade-in transition */}
          <motion.img
            src="/aery_logo.webp"
            alt="Aery Logo"
            className="absolute top-0 left-0 h-full w-full object-contain drop-shadow-lg"
            layoutId="onboarding-cat"
            initial={{ opacity: 0, scale: 0.6, filter: 'blur(4px)' }}
            animate={{
              opacity: machine.startTransition ? 1 : 0,
              scale: machine.startTransition ? 1 : 0.6,
              filter: machine.startTransition ? 'blur(0px)' : 'blur(4px)',
            }}
            transition={{
              opacity: { duration: 0.5, delay: 0.4, ease: 'easeOut' },
              scale: { duration: 0.7, delay: 0.3, ease: [0.22, 1, 0.36, 1] },
              filter: { duration: 0.5, delay: 0.4 },
              layout: { duration: 0.8 },
            }}
          />
        </div>

        {/* Text Content */}
        <div className="mt-10 flex min-h-36 flex-col items-center sm:mt-12 sm:min-h-40">
          {/* Primary Heading */}
          <div className="h-12 sm:h-14">
            <h1
              className={cn(
                'text-center text-2xl font-medium tracking-tight text-foreground sm:text-3xl',
                'transition-colors duration-300'
              )}
            >
              {typed1}
              {machine.showType1 && !machine.typed1Done && (
                <motion.span
                  className="ml-0.5 inline-block h-6 w-0.5 bg-primary/70"
                  animate={{ opacity: [1, 0] }}
                  transition={{ duration: 0.5, repeat: Number.POSITIVE_INFINITY }}
                />
              )}
            </h1>
          </div>

          {/* Secondary Text */}
          <div className="h-10 sm:h-12">
            <p className="text-center text-base text-muted-foreground sm:text-lg">
              {typed2}
              {machine.showType2 && !machine.showButton && (
                <motion.span
                  className="ml-0.5 inline-block h-4 w-0.5 bg-muted-foreground/50"
                  animate={{ opacity: [1, 0] }}
                  transition={{ duration: 0.5, repeat: Number.POSITIVE_INFINITY }}
                />
              )}
            </p>
          </div>

          {/* CTA Button */}
          <AnimatePresence>
            {machine.showButton && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                className="mt-6 sm:mt-8"
              >
                <StartButton onClick={handleStart} disabled={machine.startTransition} />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>

      {/* Subtle progress indicator during animation */}
      <AnimatePresence>
        {!machine.showButton && !machine.startTransition && (
          <motion.div
            className="absolute bottom-12 left-1/2 -translate-x-1/2 sm:bottom-16"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4 }}
          >
            <ProgressDots stage={machine.stage} showType1={machine.showType1} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// Atmospheric Background Component
function AtmosphericBackground() {
  return (
    <>
      {/* Base gradient */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-background via-background to-muted/20" />

      {/* Top subtle gradient accent */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_80%_50%_at_50%_-20%,_oklch(0.85_0.05_280_/_0.15),_transparent)]" />

      {/* Soft ambient orb - primary color */}
      <motion.div
        className="pointer-events-none absolute left-1/2 top-1/3 h-[600px] w-[600px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/[0.03] blur-3xl"
        animate={{
          scale: [1, 1.05, 1],
          opacity: [0.5, 0.7, 0.5],
        }}
        transition={{
          duration: 8,
          repeat: Number.POSITIVE_INFINITY,
          ease: 'easeInOut',
        }}
      />

      {/* Secondary ambient accent */}
      <motion.div
        className="pointer-events-none absolute right-1/4 bottom-1/4 h-[400px] w-[400px] rounded-full bg-secondary/[0.02] blur-3xl"
        animate={{
          scale: [1, 1.08, 1],
          opacity: [0.3, 0.5, 0.3],
        }}
        transition={{
          duration: 10,
          repeat: Number.POSITIVE_INFINITY,
          ease: 'easeInOut',
          delay: 2,
        }}
      />

      {/* Subtle grid pattern */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.015]"
        style={{
          backgroundImage: `
            linear-gradient(to right, var(--foreground) 1px, transparent 1px),
            linear-gradient(to bottom, var(--foreground) 1px, transparent 1px)
          `,
          backgroundSize: '80px 80px',
        }}
      />
    </>
  );
}

// Start Button Component
function StartButton({ onClick, disabled }: { onClick: () => void; disabled: boolean }) {
  return (
    <motion.button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        'group relative overflow-hidden rounded-full',
        'bg-foreground text-background',
        'px-8 py-3 text-sm font-medium tracking-wide',
        'shadow-lg shadow-foreground/10',
        'transition-all duration-300 ease-out',
        'hover:shadow-xl hover:shadow-foreground/15',
        'focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2',
        'disabled:pointer-events-none disabled:opacity-70'
      )}
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
    >
      {/* Shimmer effect on hover */}
      <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-background/10 to-transparent transition-transform duration-700 group-hover:translate-x-full" />

      <span className="relative flex items-center gap-2">
        Get Started
        <motion.svg
          xmlns="http://www.w3.org/2000/svg"
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="transition-transform duration-300 group-hover:translate-x-0.5"
          aria-hidden="true"
        >
          <path d="M5 12h14" />
          <path d="m12 5 7 7-7 7" />
        </motion.svg>
      </span>
    </motion.button>
  );
}

// Progress Dots Component
function ProgressDots({ stage, showType1 }: { stage: Stage; showType1: boolean }) {
  const getActiveIndex = () => {
    if (showType1) return 2;
    if (stage === 'reveal') return 1;
    if (stage === 'peek' || stage === 'pause') return 0;
    return -1;
  };

  const activeIndex = getActiveIndex();

  return (
    <div className="flex items-center gap-2">
      {[0, 1, 2].map(index => (
        <motion.div
          key={index}
          className={cn(
            'h-1.5 rounded-full transition-colors duration-500',
            index <= activeIndex ? 'bg-primary/60' : 'bg-muted-foreground/20'
          )}
          initial={{ width: 6 }}
          animate={{
            width: index === activeIndex ? 24 : 6,
          }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        />
      ))}
    </div>
  );
}
