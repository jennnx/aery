import { Button } from '@aery/ui/components/button';
import { Plus } from 'lucide-react';
import { Link } from 'react-router';
import { UniversalMainPadding } from '@/components/common/universal-main-padding';
import { QuizList } from './quiz-list';

export default function QuizzesPage() {
  return (
    <div className="min-h-full bg-background">
      <UniversalMainPadding>
        <div className="mb-12 flex items-end justify-between pt-8 lg:pt-12">
          <div className="space-y-1">
            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Quizzes</h1>
            <p className="text-muted-foreground text-lg">
              Manage your projects and track performance.
            </p>
          </div>
          <Link to="/quizzes/new">
            <Button className="h-10 gap-2 px-5 shadow-sm transition-all hover:shadow-md">
              <Plus className="h-4 w-4" />
              Create Quiz
            </Button>
          </Link>
        </div>

        <div>
          <QuizList />
        </div>
      </UniversalMainPadding>
    </div>
  );
}
