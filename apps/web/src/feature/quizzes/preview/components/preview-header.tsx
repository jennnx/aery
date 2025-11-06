import { Badge } from '@aery/ui/components/badge';
import { Button } from '@aery/ui/components/button';
import { ArrowLeft, RefreshCcw } from 'lucide-react';
import { Link } from 'react-router';

type PreviewHeaderProps = {
  quizId: string;
  quizTitle: string | undefined;
  onReset: () => void;
};

export function PreviewHeader({ quizId, quizTitle, onReset }: PreviewHeaderProps) {
  return (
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
          <p className="text-xs text-slate-500">Editor preview — tweaks here don't persist.</p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <Badge variant="outline">Preview</Badge>
        <Button variant="outline" size="sm" onClick={onReset}>
          <RefreshCcw className="mr-2 h-4 w-4" />
          Reset
        </Button>
      </div>
    </header>
  );
}
