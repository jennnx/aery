import { Button } from '@aery/ui/components/button.tsx';
import { ButtonGroup } from '@aery/ui/components/button-group.tsx';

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
    <ButtonGroup aria-label="Dashboard date range">
      {DASHBOARD_DATE_RANGE_OPTIONS.map(option => {
        const isActive = option.value === value;
        return (
          <Button
            key={option.value}
            variant={isActive ? 'default' : 'outline'}
            size="sm"
            onClick={() => {
              if (!isActive) {
                onValueChange(option.value);
              }
            }}
            className="px-3"
            type="button"
            aria-pressed={isActive}
          >
            {getDashboardDateRangeLabel(option.value)}
          </Button>
        );
      })}
    </ButtonGroup>
  );
}
