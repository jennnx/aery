import { AlertTriangle, CheckCircle } from 'lucide-react';
import { shallow } from 'zustand/shallow';
import { useStoreWithEqualityFn } from 'zustand/traditional';
import { useQuizDraftStore } from '@/feature/quizzes/editor/hooks/use-quiz-draft-store';

export default function SaveStatus() {
  const { hasDraft, status, dirty, lastSavedAt } = useStoreWithEqualityFn(
    useQuizDraftStore,
    s => ({
      hasDraft: s.draft !== null,
      status: s.status,
      dirty: s.dirty,
      lastSavedAt: s.lastSavedAt,
    }),
    shallow
  );

  if (!hasDraft) {
    return null;
  }

  if (status === 'saving') {
    return (
      <div className="flex items-center gap-1" role="status" aria-live="polite">
        <div className="h-2 w-2 animate-pulse rounded-full bg-amber-500" />
        <span className="text-xs text-amber-600">Saving...</span>
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div
        className="flex items-center gap-1"
        role="status"
        aria-live="assertive"
      >
        <AlertTriangle className="h-3 w-3 text-red-500" />
        <span className="text-xs text-red-600">Save failed</span>
      </div>
    );
  }

  if (dirty) {
    return (
      <div className="flex items-center gap-1" role="status" aria-live="polite">
        <div className="h-2 w-2 rounded-full bg-amber-500" />
        <span className="text-xs text-amber-600">Unsaved changes</span>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-1" role="status" aria-live="polite">
      <CheckCircle className="h-3 w-3 text-green-500" />
      <span className="text-xs text-green-600">
        Saved
        {lastSavedAt ? ` • ${new Date(lastSavedAt).toLocaleTimeString()}` : ''}
      </span>
    </div>
  );
}
