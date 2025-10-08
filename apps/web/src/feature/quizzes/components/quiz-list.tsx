import { api } from '@aery/backend/_generated/api';
import { Button } from '@aery/ui/components/button';
import { Card } from '@aery/ui/components/card';
import { useQuery } from 'convex/react';
import { Link } from 'react-router';

export function QuizList() {
  const quizzes = useQuery(api.quizzes.queries.listForActiveProfile, {});

  if (!quizzes) {
    return <div className="text-muted-foreground text-sm">Loading…</div>;
  }

  if (quizzes.length === 0) {
    return (
      <div className="border-border/60 rounded-xl border border-dashed p-10 text-center">
        <div className="space-y-2">
          <p className="text-sm font-medium">No quizzes yet</p>
          <p className="text-muted-foreground text-xs">
            Create your first quiz from the sidebar to get started.
          </p>
        </div>
      </div>
    );
  }

  const computePseudoLeads = (id: string) => {
    let hash = 0;
    for (let i = 0; i < id.length; i += 1) {
      hash = (hash * 31 + id.charCodeAt(i)) % 9973;
    }
    return 120 + (Math.abs(hash) % 380);
  };

  return (
    <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
      {quizzes.map(q => {
        const isActive = q.activeReleaseId !== null;
        const leads = computePseudoLeads(q._id);

        return (
          <Card
            key={q._id}
            className="group border-border/60 hover:border-primary/40 flex h-full flex-col justify-between transition duration-200 hover:-translate-y-1 hover:shadow-xl"
          >
            <Link
              to={`/quizzes/${q._id}`}
              className="focus-visible:ring-primary flex flex-1 flex-col focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
            >
              <div className="flex flex-1 flex-col gap-6 p-6">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 space-y-3 text-left">
                    <h2 className="text-foreground group-hover:text-primary line-clamp-2 text-lg font-semibold tracking-tight transition-colors">
                      {q.title}
                    </h2>
                    <p className="text-muted-foreground line-clamp-2 text-sm leading-relaxed">
                      {q.purpose || 'No description provided yet.'}
                    </p>
                  </div>
                  <span className="border-border/60 bg-muted text-muted-foreground inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-1 text-xs font-medium">
                    <span
                      className={`size-1.5 rounded-full ${isActive ? 'bg-emerald-500/80' : 'bg-amber-500/80'}`}
                    />
                    {isActive ? 'Active' : 'Draft'}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-4 text-sm">
                  <div className="space-y-1">
                    <p className="text-muted-foreground text-xs tracking-wide uppercase">
                      Leads
                    </p>
                    <p className="font-medium">{leads.toLocaleString()}</p>
                  </div>
                  <div className="bg-border/60 hidden h-10 w-px sm:block" />
                  <div className="space-y-1">
                    <p className="text-muted-foreground text-xs tracking-wide uppercase">
                      Created
                    </p>
                    <p className="font-medium">
                      {new Date(q._creationTime).toLocaleDateString(undefined, {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </p>
                  </div>
                </div>
              </div>
            </Link>

            <div className="border-border/60 bg-muted/40 flex items-center justify-end gap-2 border-t px-6 py-4">
              <Button variant="ghost" size="sm" asChild>
                <Link to={`/quiz/${q._id}/edit`}>Edit</Link>
              </Button>
              <Button variant="secondary" size="sm" asChild>
                <Link to={`/quizzes/${q._id}`}>Details</Link>
              </Button>
            </div>
          </Card>
        );
      })}
    </div>
  );
}
