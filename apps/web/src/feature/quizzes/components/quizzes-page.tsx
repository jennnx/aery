import { QuizList } from '@/components/quiz-list';
import { UniversalMainPadding } from '@/components/common/universal-main-padding';

export default function QuizzesPage() {
  return (
    <UniversalMainPadding>
      <div>
        <h1 className="text-xl font-semibold">Quizzes</h1>
        <div className="mt-4">
          <QuizList />
        </div>
      </div>
    </UniversalMainPadding>
  );
}
