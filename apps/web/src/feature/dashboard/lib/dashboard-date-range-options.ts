export const DASHBOARD_DATE_RANGE_OPTIONS = [
  { label: 'This Month', value: 'this-month' },
  { label: 'Last 7 Days', value: 'last-7-days' },
  { label: 'Last 30 Days', value: 'last-30-days' },
] as const;

export type DashboardDateRangeValue =
  (typeof DASHBOARD_DATE_RANGE_OPTIONS)[number]['value'];

export const DASHBOARD_DATE_RANGE_LABELS: Record<
  DashboardDateRangeValue,
  string
> = {
  'this-month': 'This Month',
  'last-7-days': 'Last 7 Days',
  'last-30-days': 'Last 30 Days',
};

export function getDashboardDateRangeLabel(
  value: DashboardDateRangeValue | null
) {
  if (!value) return 'Select range';
  return DASHBOARD_DATE_RANGE_LABELS[value] ?? 'Select range';
}

export const DASHBOARD_DATE_RANGE_VALUES: ReadonlyArray<DashboardDateRangeValue> =
  DASHBOARD_DATE_RANGE_OPTIONS.map(option => option.value);

export function isDashboardDateRangeValue(
  value: string | null | undefined
): value is DashboardDateRangeValue {
  return (DASHBOARD_DATE_RANGE_VALUES as ReadonlyArray<string>).includes(
    value ?? ''
  );
}
