import { Badge } from '@aery/ui/components/badge';
import { Button } from '@aery/ui/components/button';
import { AlertTriangle, ArrowLeft } from 'lucide-react';
import { Link } from 'react-router';
import { formatValidationError } from '@/lib/format-validation-error';

type ValidationErrorScreenProps = {
  quizId: string;
  quizTitle: string | undefined;
  validationErrors: Array<string>;
};

export function ValidationErrorScreen({
  quizId,
  quizTitle,
  validationErrors,
}: ValidationErrorScreenProps) {
  return (
    <div className="flex h-screen min-h-screen flex-col bg-slate-100/80">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white/90 px-6 py-4 shadow-sm backdrop-blur">
        <div className="flex flex-wrap items-center gap-3">
          <Link to={`/quiz/${quizId}/edit`} aria-label="Back to editor">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to editor
            </Button>
          </Link>
          <div className="hidden h-4 w-px bg-slate-200 sm:block" />
          <div className="space-y-1">
            <p className="text-sm font-semibold text-slate-800">{quizTitle ?? 'Untitled Quiz'}</p>
            <p className="text-xs text-slate-500">Can't preview yet</p>
          </div>
        </div>
        <Badge variant="outline" className="border-amber-300 bg-amber-50 text-amber-700">
          <AlertTriangle className="mr-1 h-3 w-3" />
          Invalid
        </Badge>
      </header>
      <main className="flex h-full min-h-0 flex-1 items-center justify-center p-6">
        <div className="w-full max-w-2xl space-y-6 rounded-2xl border border-slate-200 bg-white p-8 shadow-lg">
          <div className="space-y-2 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-100">
              <AlertTriangle className="h-6 w-6 text-amber-600" />
            </div>
            <h1 className="text-xl font-semibold text-slate-900">
              This quiz can't be previewed yet
            </h1>
            <p className="text-sm text-slate-600">
              Fix these issues in the editor to see a preview of your quiz:
            </p>
          </div>
          <div className="max-h-[400px] space-y-2 overflow-y-auto rounded-lg border border-slate-200 bg-slate-50 p-4">
            {validationErrors.map(error => (
              <div
                key={error}
                className="flex items-start gap-2 rounded-md bg-white p-3 text-sm shadow-sm"
              >
                <span className="text-destructive mt-0.5">•</span>
                <span className="flex-1 text-slate-700">{formatValidationError(error)}</span>
              </div>
            ))}
          </div>
          <div className="flex justify-center">
            <Link to={`/quiz/${quizId}/edit`}>
              <Button>
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Editor
              </Button>
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
