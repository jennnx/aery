import Papa from 'papaparse';

/**
 * Downloads data as a CSV file in the browser.
 *
 * @param data - Array of objects to export
 * @param filename - Name of the downloaded file (without extension)
 *
 * @example
 * ```ts
 * const leads = [
 *   { name: 'John', email: 'john@example.com', score: 8 },
 *   { name: 'Jane', email: 'jane@example.com', score: 9 }
 * ];
 * downloadCSV(leads, 'leads-export');
 * ```
 */
export function downloadCSV<T extends Record<string, unknown>>(data: T[], filename: string): void {
  if (data.length === 0) {
    console.warn('downloadCSV: No data to export');
    return;
  }

  // Convert data to CSV string using PapaParse
  const csv = Papa.unparse(data);

  // Create a Blob from the CSV string
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });

  // Create a download link and trigger download
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);

  link.setAttribute('href', url);
  link.setAttribute('download', `${filename}.csv`);
  link.style.visibility = 'hidden';

  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  // Clean up the object URL
  URL.revokeObjectURL(url);
}
