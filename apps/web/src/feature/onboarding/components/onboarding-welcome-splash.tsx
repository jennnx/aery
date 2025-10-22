import { motion } from 'motion/react';
import { useCallback, useEffect, useReducer } from 'react';
import { TestModeBadge } from '@/feature/onboarding/components/test-mode-badge';
import { useTypewriter } from '@/hooks/use-typewriter';

const WELCOME_TEXT_1 = 'Hey, welcome!';
const WELCOME_TEXT_2 = "Let's get started setting up your account!";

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
      { delay: 1000, action: { type: 'SET_STAGE', stage: 'peek' } }, // t=1.0s
      { delay: 1500, action: { type: 'SET_STAGE', stage: 'pause' } }, // t=1.5s
      { delay: 2500, action: { type: 'SET_STAGE', stage: 'reveal' } }, // t=2.5s
      // 0.5s after reveal (t=3.0s), start typing first line
      { delay: 3000, action: { type: 'SHOW_TYPE1' } },
      // Mark typed1 as done after ~1.5s of typing (t=4.5s)
      { delay: 4500, action: { type: 'TYPED1_DONE' } },
      // Start typing second line at t=5.0s
      { delay: 5000, action: { type: 'SHOW_TYPE2' } },
      // Reveal button at t=7.0s
      { delay: 7000, action: { type: 'SHOW_BUTTON' } },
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
    hidden: { opacity: 0, y: '40%' },
    peek: {
      opacity: 1,
      y: '30%',
      transition: {
        duration: 0.5,
        ease: [0.4, 0, 0.2, 1] as [number, number, number, number],
      },
    },
    pause: { opacity: 1, y: '34%' },
    reveal: {
      opacity: 1,
      y: '0%',
      transition: {
        duration: 1.5,
        ease: [0.4, 0, 0.2, 1] as [number, number, number, number],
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
    await new Promise(resolve => setTimeout(resolve, 1500));
    onStart();
  }, [onStart]);

  // Typewriter effects
  const typed1 = useTypewriter(
    WELCOME_TEXT_1,
    machine.showType1,
    Math.floor(1000 / WELCOME_TEXT_1.length)
  );
  const typed2 = useTypewriter(
    WELCOME_TEXT_2,
    machine.showType2,
    Math.floor(1500 / WELCOME_TEXT_2.length)
  );

  return (
    <div className="flex h-screen flex-col items-center justify-center">
      {testMode && <TestModeBadge />}
      <motion.div className="relative h-32 w-32 overflow-visible">
        {/* Cat image with scale-down and fade-out transition */}
        <motion.img
          src={catSrc}
          alt="Cat"
          className="absolute top-0 left-0 h-full w-full object-contain"
          initial="hidden"
          animate={
            machine.startTransition
              ? {
                  scale: 0.5,
                  opacity: 0,
                  y: '0%',
                }
              : machine.stage
          }
          variants={variants}
          transition={
            machine.startTransition
              ? {
                  scale: { duration: 0.8, ease: [0.4, 0, 0.2, 1] },
                  opacity: { duration: 0.6, delay: 0.4, ease: 'easeInOut' },
                }
              : undefined
          }
        />
        {/* Aery logo with fade-in transition */}
        <motion.img
          src="/aery_logo.webp"
          alt="Aery Logo"
          className="absolute top-0 left-0 h-full w-full object-contain"
          layoutId="onboarding-cat"
          initial={{ opacity: 0, scale: 0.5 }}
          animate={{
            opacity: machine.startTransition ? 1 : 0,
            scale: 0.5,
          }}
          transition={{
            opacity: { duration: 0.6, delay: 0.5, ease: 'easeInOut' },
            scale: { duration: 0.8, ease: [0.4, 0, 0.2, 1] },
            layout: { duration: 1 },
          }}
        />
      </motion.div>
      <div className="mt-12 flex min-h-40 flex-col items-center">
        <div className="h-16">
          <h1 className="min-h-12 text-center text-4xl font-bold">{typed1}</h1>
        </div>
        <div className="h-16">
          <h2 className="min-h-10 text-center text-2xl font-medium">{typed2}</h2>
        </div>
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: machine.showButton ? 1 : 0 }}
          transition={{ duration: 0.7, ease: [0.4, 0, 0.2, 1] }}
        >
          {machine.showButton && (
            <button
              className="cursor-pointer rounded-lg bg-black px-8 py-3 text-lg font-semibold text-white shadow-lg transition hover:bg-neutral-800"
              type="button"
              onClick={handleStart}
            >
              Let&apos;s go!
            </button>
          )}
        </motion.div>
      </div>
    </div>
  );
}
