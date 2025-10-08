import { useMemo } from 'react';

// Very lightweight inline diff: show before/after blocks for now (MVP).
// Can be replaced later with a word-level diff renderer.
export function MagicDiffPreview({
  before,
  after,
}: {
  before: string;
  after: string;
}) {
  const trimmedBefore = useMemo(() => before.trim(), [before]);
  const trimmedAfter = useMemo(() => after.trim(), [after]);

  return (
    <div className="grid gap-2">
      <div className="bg-muted/30 rounded-md border p-2 text-sm">
        <div className="text-muted-foreground mb-1 text-[11px]">Current</div>
        {trimmedBefore || '—'}
      </div>
      <div className="bg-background rounded-md border p-2 text-sm">
        <div className="text-muted-foreground mb-1 text-[11px]">Suggestion</div>
        {trimmedAfter || '—'}
      </div>
    </div>
  );
}
