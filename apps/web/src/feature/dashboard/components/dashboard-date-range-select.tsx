import {
  DASHBOARD_DATE_RANGE_OPTIONS,
  type DashboardDateRangeValue,
  getDashboardDateRangeLabel,
} from '../lib/dashboard-date-range-options';

type DashboardDateRangeSelectProps = {
  value: DashboardDateRangeValue;
  onValueChange: (value: DashboardDateRangeValue) => void;
};

export function DashboardDateRangeSelect({ value, onValueChange }: DashboardDateRangeSelectProps) {
  return (
    <fieldset
      className="inline-flex items-center gap-1 rounded-lg border border-border/40 bg-muted/30 p-1"
      aria-label="Dashboard date range"
    >
      {DASHBOARD_DATE_RANGE_OPTIONS.map(option => {
        const isActive = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            onClick={() => {
              if (!isActive) {
                onValueChange(option.value);
              }
            }}
            className={`rounded-md px-3 py-1.5 text-sm font-medium transition-all ${
              isActive
                ? 'bg-background text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
            aria-pressed={isActive}
          >
            {getDashboardDateRangeLabel(option.value)}
          </button>
        );
      })}
    </fieldset>
  );
}
