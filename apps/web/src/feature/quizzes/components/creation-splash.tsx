import { SparklesText } from '@/components/splash/sparkles-text';
import { MorphingText } from '@/components/splash/morphing-text';

export default function CreationSplash({
  state,
}: {
  state: 'pending' | 'inProgress' | 'success' | 'failed' | 'canceled' | 'idle';
}) {
  const subtexts = [
    'Drafting questions',
    'Shaping results',
    'Polishing copy',
    'Tuning difficulty',
  ];

  return (
    <div className="flex min-h-screen flex-col items-center justify-center">
      <SparklesText className="text-4xl md:text-6xl">
        Creating your quiz
      </SparklesText>
      <MorphingText className="mt-16 !text-lg" texts={subtexts} />
      {state === 'failed' || state === 'canceled' ? (
        <div className="text-destructive mt-6 text-sm">
          Something went wrong. Please try again.
        </div>
      ) : null}
    </div>
  );
}
