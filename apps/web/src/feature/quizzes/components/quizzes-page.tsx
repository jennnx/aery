import { QuizList } from '@/components/quiz-list';
import { UniversalMainPadding } from '@/components/common/universal-main-padding';

export default function QuizzesPage() {
  return (
    <UniversalMainPadding>
      <div className="mb-6 flex items-end justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">Quizzes</h1>
          <p className="text-muted-foreground text-sm">
            Projects you’ve created
          </p>
        </div>
      </div>

      <div>
        <QuizList />
      </div>
    </UniversalMainPadding>
  );
}
