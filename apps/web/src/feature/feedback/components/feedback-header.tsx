import { useMemo } from 'react';

export default function FeedbackHeader() {
  // Keeping the memoized node as-is to avoid reflows
  const header = useMemo(
    () => (
      <div className="text-center">
        <div className="text-lg font-semibold">
          Tell us one thing that would make Aery better.
        </div>
        <div className="text-muted-foreground mt-1 text-sm">
          We read every comment within 24 hours.
        </div>
      </div>
    ),
    []
  );
  return header;
}
