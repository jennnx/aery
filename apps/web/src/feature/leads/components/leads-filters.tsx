import { Search } from 'lucide-react';
import { Input } from '@aery/ui/components/input';
import { Button } from '@aery/ui/components/button';
import Select from '@aery/ui/components/select';
import { useQuery } from 'convex/react';
import { api } from '@aery/backend/_generated/api';
import { useMemo } from 'react';

interface LeadsFiltersProps {
  quizFilter?: string;
  searchText: string;
  dateFrom?: number;
  dateTo?: number;
  onQuizChange: (quizId: string | undefined) => void;
  onSearchChange: (search: string) => void;
  onDateRangeChange: (from: number | undefined, to: number | undefined) => void;
}

const DAY_MS = 24 * 60 * 60 * 1000;

type DateRangePreset = 'all' | 'last-7-days' | 'last-30-days' | 'this-month';

export function LeadsFilters({
  quizFilter,
  searchText,
  dateFrom,
  dateTo,
  onQuizChange,
  onSearchChange,
  onDateRangeChange,
}: LeadsFiltersProps) {
  // Fetch all quizzes for the dropdown
  const quizzes = useQuery(api.quizzes.queries.listForActiveProfile, {});

  // Determine current date range preset
  const currentPreset = useMemo((): DateRangePreset => {
    if (!dateFrom && !dateTo) return 'all';

    const now = Date.now();
    const sevenDaysAgo = now - 7 * DAY_MS;
    const thirtyDaysAgo = now - 30 * DAY_MS;
    const startOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1).getTime();

    // Check if matches "last 7 days"
    if (dateFrom && Math.abs(dateFrom - sevenDaysAgo) < DAY_MS && !dateTo) {
      return 'last-7-days';
    }

    // Check if matches "last 30 days"
    if (dateFrom && Math.abs(dateFrom - thirtyDaysAgo) < DAY_MS && !dateTo) {
      return 'last-30-days';
    }

    // Check if matches "this month"
    if (dateFrom && Math.abs(dateFrom - startOfMonth) < DAY_MS && !dateTo) {
      return 'this-month';
    }

    return 'all';
  }, [dateFrom, dateTo]);

  const handleDateRangePresetChange = (preset: DateRangePreset) => {
    const now = Date.now();

    switch (preset) {
      case 'all':
        onDateRangeChange(undefined, undefined);
        break;
      case 'last-7-days': {
        const from = now - 7 * DAY_MS;
        onDateRangeChange(from, undefined);
        break;
      }
      case 'last-30-days': {
        const from = now - 30 * DAY_MS;
        onDateRangeChange(from, undefined);
        break;
      }
      case 'this-month': {
        const from = new Date(new Date().getFullYear(), new Date().getMonth(), 1).getTime();
        onDateRangeChange(from, undefined);
        break;
      }
    }
  };

  const hasActiveFilters = quizFilter || searchText || dateFrom || dateTo;

  const handleClearFilters = () => {
    onQuizChange(undefined);
    onSearchChange('');
    onDateRangeChange(undefined, undefined);
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Filter Controls */}
      <div className="flex flex-wrap items-center gap-3">
        {/* Quiz Filter */}
        <Select.Root
          value={quizFilter || 'all'}
          onValueChange={value => onQuizChange(value === 'all' ? undefined : value)}
        >
          <Select.Trigger
            className={`w-[200px] ${quizFilter ? 'border-primary' : ''}`}
            aria-label="Filter by quiz"
          >
            <Select.Value className="truncate">
              {(value: string) => {
                if (value === 'all') return 'All quizzes';
                const quiz = quizzes?.find(q => q._id === value);
                return quiz?.title ?? 'All quizzes';
              }}
            </Select.Value>
            <Select.Icon />
          </Select.Trigger>
          <Select.Portal>
            <Select.Positioner>
              <Select.Popup>
                <Select.Item value="all">All quizzes</Select.Item>
                {quizzes?.map(quiz => (
                  <Select.Item key={quiz._id} value={quiz._id}>
                    <Select.ItemText>{quiz.title}</Select.ItemText>
                  </Select.Item>
                ))}
              </Select.Popup>
            </Select.Positioner>
          </Select.Portal>
        </Select.Root>

        {/* Date Range Filter */}
        <Select.Root value={currentPreset} onValueChange={handleDateRangePresetChange}>
          <Select.Trigger
            className={`w-[180px] ${dateFrom || dateTo ? 'border-primary' : ''}`}
            aria-label="Filter by date range"
          >
            <Select.Value>
              {(value: DateRangePreset) => {
                const labels: Record<DateRangePreset, string> = {
                  all: 'All time',
                  'last-7-days': 'Last 7 days',
                  'last-30-days': 'Last 30 days',
                  'this-month': 'This month',
                };
                return labels[value] ?? 'All time';
              }}
            </Select.Value>
            <Select.Icon />
          </Select.Trigger>
          <Select.Portal>
            <Select.Positioner>
              <Select.Popup>
                <Select.Item value="all">
                  <Select.ItemText>All time</Select.ItemText>
                </Select.Item>
                <Select.Item value="last-7-days">
                  <Select.ItemText>Last 7 days</Select.ItemText>
                </Select.Item>
                <Select.Item value="last-30-days">
                  <Select.ItemText>Last 30 days</Select.ItemText>
                </Select.Item>
                <Select.Item value="this-month">
                  <Select.ItemText>This month</Select.ItemText>
                </Select.Item>
              </Select.Popup>
            </Select.Positioner>
          </Select.Portal>
        </Select.Root>

        {/* Search Input */}
        <div className="relative flex-1 min-w-[200px] max-w-md">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search leads..."
            value={searchText}
            onChange={e => onSearchChange(e.target.value)}
            className={`pl-9 ${searchText ? 'border-primary' : ''}`}
          />
        </div>

        {/* Clear Filters Button */}
        {hasActiveFilters && (
          <Button variant="outline" size="sm" onClick={handleClearFilters}>
            Clear filters
          </Button>
        )}
      </div>
    </div>
  );
}
