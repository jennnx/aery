export function formatAverageLeadScore(score: number | string): string {
  if (score === 0) {
    return '';
  }
  if (typeof score === 'number') {
    return score.toFixed(1);
  }
  return score;
}
