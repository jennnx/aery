import type { Answer, QuizReleasePayload } from '@aery/types/index';
import * as React from 'react';
import Markdown from '@/components/markdown';

type Props = {
  payload: QuizReleasePayload;
  answers: Array<Answer | null>;
  onBack?: () => void;
};

export default function ResultStage({ payload, answers, onBack }: Props) {
  const [isLoading, setIsLoading] = React.useState(true);
  const [markdown, setMarkdown] = React.useState<string | null>(null);

  React.useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setMarkdown(null);

    const total = payload.Q.length;
    const answered = answers.filter(a => a !== null).length;

    const compute = async () => {
      await new Promise(r => setTimeout(r, 1400));
      if (cancelled) return;
      const md = `# Your personalized result\n\nThanks for taking the quiz!\n\n- Total questions: ${total}\n- You answered: ${answered}\n\n> This is a placeholder result for development. Actual logic arrives in later milestones.`;
      setMarkdown(md);
      setIsLoading(false);
    };
    void compute();

    return () => {
      cancelled = true;
    };
  }, [payload, answers]);

  if (isLoading) {
    return (
      <div className="mx-auto flex max-w-2xl flex-col items-center p-6 text-center">
        <div className="animate-bounce text-6xl">✨</div>
        <h1 className="mt-4 text-2xl font-bold">Cooking up your result…</h1>
        <p className="mt-2 text-gray-700">
          Our tiny quiz gremlins are crunching numbers and sprinkling a little magic.
        </p>
        <div className="mt-6 h-2 w-full overflow-hidden rounded bg-gray-100">
          <div
            className="h-full animate-[progress_1.2s_ease-in-out_infinite] bg-blue-600"
            style={{ width: '40%' }}
          />
        </div>
        <style>
          {
            '@keyframes progress {0%{transform: translateX(-100%)}50%{transform: translateX(0%)}100%{transform: translateX(100%)}}'
          }
        </style>
        {onBack ? (
          <button
            type="button"
            className="mt-6 inline-flex items-center rounded bg-gray-100 px-4 py-2 text-gray-900 hover:bg-gray-200"
            onClick={onBack}
          >
            Back
          </button>
        ) : null}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl p-6">
      <Markdown content={markdown ?? ''} />
      {onBack ? (
        <div className="mt-6">
          <button
            type="button"
            className="inline-flex items-center rounded bg-gray-100 px-4 py-2 text-gray-900 hover:bg-gray-200"
            onClick={onBack}
          >
            Back
          </button>
        </div>
      ) : null}
    </div>
  );
}
