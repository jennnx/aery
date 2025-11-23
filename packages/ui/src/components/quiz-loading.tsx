import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';

export type LoadingContext = 'generating' | 'analyzing';

interface QuizLoadingProps {
  context?: LoadingContext;
  className?: string;
}

const LOADING_MESSAGES = {
  generating: [
    'Analyzing your answers...',
    'Understanding your specific needs...',
    'Researching best practices...',
    'Good things take time...',
    'Crafting a personalized response...',
    'Synthesizing key insights...',
    'Finalizing your report...',
    'Applying final polish...',
    'Almost ready...',
    'Just a moment longer...',
  ],
  analyzing: [
    'Processing responses...',
    'Identifying patterns...',
    'Comparing benchmarks...',
    'Structuring data...',
    'Generating insights...',
    'Almost there...',
  ],
};

function BreathingRing() {
  return (
    <div className="relative flex h-full w-full items-center justify-center">
      <motion.div
        className="absolute inset-0 rounded-full border border-[var(--primary)]"
        animate={{
          scale: [1, 1.15, 1],
          opacity: [0.1, 0.3, 0.1],
        }}
        transition={{
          duration: 3,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
      />
      <motion.div
        className="absolute inset-[15%] rounded-full border border-[var(--primary)] border-t-transparent border-l-transparent opacity-40"
        animate={{ rotate: 360 }}
        transition={{ duration: 3, repeat: Infinity, ease: 'linear' }}
      />
      <motion.div
        className="h-[8%] w-[8%] rounded-full bg-[var(--primary)]"
        animate={{
          scale: [1, 1.5, 1],
          opacity: [0.5, 1, 0.5],
        }}
        transition={{
          duration: 2,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
      />
    </div>
  );
}

function OrbitingDots() {
  return (
    <div className="relative flex h-full w-full items-center justify-center">
      {/* Center Core */}
      <motion.div
        className="absolute h-[10%] w-[10%] rounded-full bg-[var(--primary)] opacity-20"
        animate={{ scale: [1, 0.8, 1] }}
        transition={{ duration: 2, repeat: Infinity }}
      />

      {/* Orbit 1 */}
      <motion.div
        className="absolute inset-0 rounded-full border border-[var(--primary)] opacity-10"
        animate={{ rotate: 360 }}
        transition={{ duration: 12, repeat: Infinity, ease: 'linear' }}
      >
        <motion.div className="absolute -top-[1.5%] left-1/2 h-[3%] w-[3%] -translate-x-1/2 rounded-full bg-[var(--primary)]" />
      </motion.div>

      {/* Orbit 2 */}
      <motion.div
        className="absolute inset-[20%] rounded-full border border-[var(--primary)] opacity-10"
        animate={{ rotate: -360 }}
        transition={{ duration: 9, repeat: Infinity, ease: 'linear' }}
      >
        <motion.div className="absolute -bottom-[2%] left-1/2 h-[3.5%] w-[3.5%] -translate-x-1/2 rounded-full bg-[var(--primary)]" />
      </motion.div>

      {/* Orbit 3 */}
      <motion.div
        className="absolute inset-[10%] rounded-full border border-transparent"
        animate={{ rotate: 180 }}
        transition={{ duration: 15, repeat: Infinity, ease: 'linear' }}
      >
        <motion.div className="absolute top-1/2 -right-[1.5%] h-[2.5%] w-[2.5%] -translate-y-1/2 rounded-full bg-[var(--primary)] opacity-60" />
      </motion.div>
    </div>
  );
}

function RipplePulse() {
  return (
    <div className="relative flex h-full w-full items-center justify-center">
      {[0, 1, 2].map(i => (
        <motion.div
          key={i}
          className="absolute inset-0 rounded-full border border-[var(--primary)]"
          initial={{ opacity: 0, scale: 0.2 }}
          animate={{ opacity: [0, 0.3, 0], scale: [0.2, 1.1] }}
          transition={{
            duration: 4,
            repeat: Infinity,
            delay: i * 1.3,
            ease: 'easeOut',
          }}
        />
      ))}
      <div className="h-[5%] w-[5%] rounded-full bg-[var(--primary)]" />
    </div>
  );
}

const ANIMATIONS = [BreathingRing, OrbitingDots, RipplePulse];

export function QuizLoading({ context = 'generating', className }: QuizLoadingProps) {
  const messages = LOADING_MESSAGES[context];
  const [msgIndex, setMsgIndex] = useState(0);
  const [animIndex, setAnimIndex] = useState(0);

  // Cycle messages every 6 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      setMsgIndex(prev => (prev + 1) % messages.length);
    }, 6000);
    return () => clearInterval(interval);
  }, [messages.length]);

  // Cycle animations every 10 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      setAnimIndex(prev => (prev + 1) % ANIMATIONS.length);
    }, 10000);
    return () => clearInterval(interval);
  }, []);

  const CurrentAnimation = ANIMATIONS[animIndex] ?? BreathingRing;

  return (
    <div className={`flex flex-col items-center justify-center w-full ${className}`}>
      {/* Animation Container */}
      <div className="relative flex h-64 w-64 sm:h-96 sm:w-96 items-center justify-center">
        <AnimatePresence mode="wait">
          <motion.div
            key={animIndex}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.1 }}
            transition={{ duration: 1.2 }}
            className="absolute inset-0 flex items-center justify-center p-4"
          >
            <CurrentAnimation />
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Text Cycler */}
      <div className="mt-8 sm:mt-12 lg:mt-24 h-8 w-full overflow-hidden text-center px-4">
        <AnimatePresence mode="wait">
          <motion.p
            key={messages[msgIndex]}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.8 }}
            className="text-muted-foreground text-base sm:text-lg font-medium tracking-wide"
          >
            {messages[msgIndex]}
          </motion.p>
        </AnimatePresence>
      </div>
    </div>
  );
}
