import { QuizList } from '@/components/quiz-list';
import { UniversalMainPadding } from '@/components/common/universal-main-padding';
import { Button } from '@aery/ui/components/button';
import { Plus } from 'lucide-react';
import { Link } from 'react-router';

export default function QuizzesPage() {
  return (
    <UniversalMainPadding>
      <div className="mb-6 flex items-end justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">Quizzes</h1>
          <p className="text-muted-foreground text-sm">
            Projects you've created
          </p>
        </div>
        <Link to="/quizzes/new">
          <Button className="gap-2">
            <Plus className="h-4 w-4" />
            New Quiz
          </Button>
        </Link>
      </div>

      <div>
        <QuizList />
      </div>
    </UniversalMainPadding>
  );
}
