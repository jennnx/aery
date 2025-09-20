import { QuizList } from '../components/quiz-list';
import { UniversalMainPadding } from '@/components/common/universal-main-padding';

export default function Home() {
  return (
    <UniversalMainPadding>
      <div className="">
        <h1 className="text-xl font-semibold">Your Quizzes</h1>
        <div className="mt-4">
          <QuizList />
        </div>
      </div>
    </UniversalMainPadding>
  );
}
