import type { Row } from '@tanstack/react-table';

/**
 * Custom sorting function for lead scores that handles mixed number and string types.
 *
 * Sorting order:
 * - Descending (default, best first): Numbers (10→1), then Strings (A→Z)
 * - Ascending (worst first): Strings (Z→A), then Numbers (1→10)
 *
 * Examples:
 * - Descending: [10, 9, 8, 1, "A", "B", "Hot", "Warm"]
 * - Ascending: ["Warm", "Hot", "B", "A", 1, 8, 9, 10]
 *
 * @param rowA - First row to compare
 * @param rowB - Second row to compare
 * @param columnId - ID of the column being sorted
 * @returns Negative if a < b, positive if a > b, 0 if equal
 */
export const leadScoreSorter = <TData extends Record<string, unknown>>(
  rowA: Row<TData>,
  rowB: Row<TData>,
  columnId: string
): number => {
  const scoreA = rowA.getValue<number | string>(columnId);
  const scoreB = rowB.getValue<number | string>(columnId);

  const aIsNumber = typeof scoreA === 'number';
  const bIsNumber = typeof scoreB === 'number';

  // Both are numbers: sort by magnitude
  if (aIsNumber && bIsNumber) {
    return scoreA - scoreB; // TanStack will flip for desc
  }

  // Both are strings: sort alphabetically (A is better than Z)
  if (!aIsNumber && !bIsNumber) {
    // For strings: A→Z in ascending (which becomes Z→A when TanStack flips for desc)
    // But we want A→Z in desc, so we need to reverse here
    return String(scoreB).localeCompare(String(scoreA));
  }

  // Mixed types: numbers should come first in descending (better scores)
  // In ascending order (TanStack default before flip), strings come first
  // When TanStack flips for desc, numbers will come first
  return aIsNumber ? 1 : -1;
};
