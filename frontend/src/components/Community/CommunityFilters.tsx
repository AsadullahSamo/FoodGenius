import type { CommunityActivity } from '../../types/community';

export interface CommunityFiltersProps {
  filterType: 'all' | CommunityActivity['activityType'];
  onFilterChange: (filter: 'all' | CommunityActivity['activityType']) => void;
  timeWindow: '7d' | '14d' | '30d';
  onTimeWindowChange: (window: '7d' | '14d' | '30d') => void;
}

const FILTER_OPTIONS: Array<{ value: CommunityFiltersProps['filterType']; label: string }> = [
  { value: 'all', label: 'All activity' },
  { value: 'review_created', label: 'Reviews' },
  { value: 'recipe_shared', label: 'Shares' },
  { value: 'achievement_earned', label: 'Achievements' },
  { value: 'helpful_vote_given', label: 'Helpful votes' },
];

const TIME_OPTIONS: Array<{ value: CommunityFiltersProps['timeWindow']; label: string }> = [
  { value: '7d', label: 'Last 7 days' },
  { value: '14d', label: 'Last 14 days' },
  { value: '30d', label: 'Last 30 days' },
];

export default function CommunityFilters({ filterType, onFilterChange, timeWindow, onTimeWindowChange }: CommunityFiltersProps) {
  return (
    <div className="flex flex-wrap items-center gap-3" aria-label="Community filters">
      <label className="text-xs font-semibold uppercase tracking-wide text-gray-500">Activity</label>
      <div className="flex items-center gap-2">
        <select
          value={filterType}
          onChange={e => onFilterChange(e.target.value as CommunityFiltersProps['filterType'])}
          className="rounded-xl border border-gray-200 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-400"
        >
          {FILTER_OPTIONS.map(opt => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>
        <select
          value={timeWindow}
          onChange={e => onTimeWindowChange(e.target.value as CommunityFiltersProps['timeWindow'])}
          className="rounded-xl border border-gray-200 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-400"
        >
          {TIME_OPTIONS.map(opt => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>
      </div>
    </div>
  );
}
