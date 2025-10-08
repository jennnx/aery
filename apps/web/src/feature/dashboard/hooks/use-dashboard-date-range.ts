import { useLocalStorage } from '@uidotdev/usehooks';
import { useEffect } from 'react';
import {
  type DashboardDateRangeValue,
  isDashboardDateRangeValue,
} from '../lib/dashboard-date-range-options';

export function useDashboardDateRange() {
  const [storedRange, setStoredRange] = useLocalStorage<string>(
    'aery.dashboard.dateRange',
    'this-month'
  );

  const dateRange: DashboardDateRangeValue = isDashboardDateRangeValue(
    storedRange
  )
    ? storedRange
    : 'this-month';

  useEffect(() => {
    // In case of corrupted saved data, reset to default
    if (!isDashboardDateRangeValue(storedRange)) {
      setStoredRange('this-month');
    }
  }, [storedRange, setStoredRange]);

  const handleRangeChange = (value: DashboardDateRangeValue) => {
    setStoredRange(value);
  };

  return { dateRange, handleRangeChange };
}
