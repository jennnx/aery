import { QuizList } from '../components/quiz-list';

export default function Home() {
  return (
    <div className="">
      <h1 className="text-xl font-semibold">Your Quizzes</h1>
      <div className="mt-4">
        <QuizList />
      </div>
    </div>
  );
}
