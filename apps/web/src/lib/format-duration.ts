export function formatShortDuration(ms: number | null | undefined): string {
  if (!(typeof ms === 'number') || ms <= 0 || !Number.isFinite(ms)) return '—';
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  if (minutes <= 0) return `${seconds}s`;
  return `${minutes}m ${seconds.toString().padStart(2, '0')}s`;
}
