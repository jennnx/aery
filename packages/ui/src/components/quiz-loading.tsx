import { LoadingShapesAnimation } from './loading-blueprint';
import { RotatingWords } from './rotating-words';

export type LoadingContext = 'generating' | 'analyzing';

interface QuizLoadingProps {
  context?: LoadingContext;
  className?: string;
}

const LOADING_CONFIGS = {
  generating: {
    text: 'Generating your',
    words: [
      'results',
      'custom report',
      'personalized insights',
      'tailored recommendations',
      'unique analysis',
    ],
  },
  analyzing: {
    text: 'Analyzing your',
    words: ['responses', 'preferences', 'choices', 'answers', 'insights'],
  },
} as const;

export function QuizLoading({ context = 'generating', className }: QuizLoadingProps) {
  const config = LOADING_CONFIGS[context];

  return (
    <div className={className}>
      <div className="max-w-4xl w-full mt-0 md:mt-20">
        <LoadingShapesAnimation />
      </div>
      <RotatingWords
        className="text-lg font-medium mt-8"
        text={config.text}
        words={[...config.words]}
      />
    </div>
  );
}
