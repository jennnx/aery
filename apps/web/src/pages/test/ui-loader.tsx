import { QuizLoading } from '@aery/ui/components/quiz-loading';

export default function UILoaderPage() {
  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-8">
      <QuizLoading context="generating" className="flex flex-col items-center gap-8" />
    </div>
  );
}
