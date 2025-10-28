export function calculateAverageLeadScore(
  scores: Array<number | string | null | undefined>
): number | string {
  if (scores.length === 0) {
    return '-';
  }

  const numericScores: number[] = [];
  const stringScores: string[] = [];

  for (const score of scores) {
    if (typeof score === 'number') {
      numericScores.push(score);
    } else if (typeof score === 'string') {
      stringScores.push(score);
    }
  }

  if (numericScores.length > 0) {
    const sum = numericScores.reduce((acc, score) => acc + score, 0);
    return sum / numericScores.length;
  }

  if (stringScores.length > 0) {
    const frequencyMap = new Map<string, number>();
    for (const score of stringScores) {
      frequencyMap.set(score, (frequencyMap.get(score) ?? 0) + 1);
    }

    let mode = '';
    let maxCount = 0;
    for (const [score, count] of frequencyMap) {
      if (count > maxCount || mode === '') {
        maxCount = count;
        mode = score;
      }
    }
    return mode;
  }

  return 0;
}
