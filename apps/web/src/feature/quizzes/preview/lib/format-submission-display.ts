export function formatSubmissionDisplay(submissionData: string | null | undefined): string | null {
  if (!submissionData || submissionData.length === 0) return null;
  try {
    const parsed: unknown = JSON.parse(submissionData);
    return JSON.stringify(parsed, null, 2);
  } catch (error) {
    console.error('Error parsing submission data:', error);
    return null;
  }
}
