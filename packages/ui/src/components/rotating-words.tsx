import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';

const ROTATION_INTERVAL_MS = 5000;

interface RotatingWordsProps {
  text?: string;
  words?: [string, ...string[]]; // Non-empty array
  className?: string;
  intervalMs?: number;
}

export function RotatingWords({
  text = 'Rotate',
  words = ['Word 1', 'Word 2', 'Word 3'],
  className = '',
  intervalMs = ROTATION_INTERVAL_MS,
}: RotatingWordsProps) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setIndex(prevIndex => (prevIndex + 1) % words.length);
    }, intervalMs);

    return () => clearInterval(interval);
  }, [words.length, intervalMs]);

  return (
    <div className={`flex items-center justify-center gap-1.5 ${className}`}>
      {text}{' '}
      <AnimatePresence mode="wait">
        <motion.span
          key={words[index]}
          initial={{ opacity: 0, y: -40 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 40 }}
          transition={{ duration: 0.5 }}
        >
          {words[index]}
        </motion.span>
      </AnimatePresence>
    </div>
  );
}
