import { QuizList } from '@/components/quiz-list';

export default function Quizzes() {
  return (
    <div>
      <h1 className="text-xl font-semibold">Quizzes</h1>
      <div className="mt-4">
        <QuizList />
      </div>
    </div>
  );
}
