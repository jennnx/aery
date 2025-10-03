import { Link } from 'react-router';
import { useQuery } from 'convex/react';
import { api } from '@aery/backend/_generated/api';
import { Button } from '@aery/ui/components/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@aery/ui/components/table';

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

  return (
    <div className="rounded-xl border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="pl-4">Quiz</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Leads</TableHead>
            <TableHead className="pr-4 text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {quizzes.map(q => {
            const isActive = q.activeReleaseId !== null;
            const leads = Math.floor(50 + Math.random() * 450);
            return (
              <TableRow key={q._id} className="group">
                <TableCell className="pl-4">
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium tracking-tight">
                      {q.title}
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  <span className="text-muted-foreground inline-flex items-center gap-1 text-xs">
                    <span
                      className={`inline-block size-1.5 rounded-full ${isActive ? 'bg-emerald-500/80' : 'bg-amber-500/80'}`}
                    />
                    {isActive ? 'Active' : 'Inactive'}
                  </span>
                </TableCell>
                <TableCell>
                  <span className="text-sm">{leads.toLocaleString()}</span>
                </TableCell>
                <TableCell className="pr-4">
                  <div className="flex items-center justify-end gap-2">
                    <Button variant="ghost" size="sm" asChild>
                      <Link to={`/quiz/${q._id}/edit`}>Edit</Link>
                    </Button>
                    <Button variant="outline" size="sm" asChild>
                      <Link to={`/quizzes/${q._id}`}>Details</Link>
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
