import { api } from '@aery/backend/_generated/api';
import { Button } from '@aery/ui/components/button';
import { Card } from '@aery/ui/components/card';
import { useQuery } from 'convex/react';
import { Link } from 'react-router';

export function QuizList() {
  const quizzes = useQuery(api.quizzes.queries.listForActiveProfile, {});

  if (!quizzes) {
    return (
      <div className="text-muted-foreground py-12 text-center text-sm">Loading your quizzes…</div>
    );
  }

  if (quizzes.length === 0) {
    return (
      <div className="border-border/40 bg-muted/10 flex min-h-[300px] flex-col items-center justify-center rounded-2xl border border-dashed p-10 text-center">
        <div className="max-w-md space-y-4">
          <div className="bg-muted/20 mx-auto flex size-12 items-center justify-center rounded-full">
            <span className="text-2xl">✨</span>
          </div>
          <div className="space-y-1">
            <p className="text-lg font-medium">No quizzes yet</p>
            <p className="text-muted-foreground text-sm leading-relaxed">
              Create your first quiz to start capturing leads and engaging your audience.
            </p>
          </div>
          <div className="pt-2">
            <Button asChild={true}>
              <Link to="/quizzes/new">Create Quiz</Link>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:gap-8 xl:grid-cols-3">
      {quizzes.map(q => {
        const isActive = q.activeReleaseId !== null;

        return (
          <Card
            key={q._id}
            className="group border-border/40 bg-card/50 hover:border-primary/20 hover:bg-card hover:shadow-sm relative flex h-full flex-col justify-between overflow-hidden transition-all duration-300"
          >
            <Link
              to={`/quizzes/${q._id}`}
              className="focus-visible:ring-primary absolute inset-0 z-10 rounded-xl focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
            >
              <span className="sr-only">View details for {q.title}</span>
            </Link>

            <div className="flex flex-1 flex-col gap-6 p-6 md:p-8">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 space-y-2 text-left">
                  <h2 className="text-foreground text-xl font-semibold tracking-tight transition-colors">
                    {q.title}
                  </h2>
                  <p className="text-muted-foreground line-clamp-2 text-sm leading-relaxed">
                    {q.purpose || 'No description provided yet.'}
                  </p>
                </div>
                <div
                  className={`relative flex size-2.5 shrink-0 rounded-full ${
                    isActive ? 'bg-emerald-500' : 'bg-amber-500'
                  }`}
                >
                  {isActive && (
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                  )}
                </div>
              </div>

              <div className="mt-auto grid grid-cols-2 gap-4 border-t border-border/30 pt-6">
                <div className="space-y-0.5">
                  <p className="text-muted-foreground text-xs font-medium">Leads</p>
                  <p className="text-xl font-medium tabular-nums">{q.leads}</p>
                </div>
                <div className="space-y-0.5">
                  <p className="text-muted-foreground text-xs font-medium">Created</p>
                  <p className="text-sm font-medium">
                    {new Date(q._creationTime).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-muted/10 group-hover:bg-muted/20 flex items-center justify-between gap-2 border-t border-border/30 px-6 py-3 transition-colors md:px-8">
              <span className="text-muted-foreground/80 text-xs font-medium">
                {isActive ? 'Live' : 'Draft'}
              </span>
              <div className="relative z-20 flex items-center gap-3">
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-8 px-2 text-xs hover:bg-background/80"
                  asChild={true}
                >
                  <Link to={`/quizzes/${q._id}`}>Analytics</Link>
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 border-border/40 bg-background/50 px-3 text-xs hover:bg-background"
                  asChild={true}
                >
                  <Link to={`/quiz/${q._id}/edit`}>Edit Quiz</Link>
                </Button>
              </div>
            </div>
          </Card>
        );
      })}
    </div>
  );
}
