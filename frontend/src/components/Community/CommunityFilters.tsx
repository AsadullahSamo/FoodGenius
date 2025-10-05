
export interface CommunityFiltersProps {
  timeWindow: '7d' | '14d' | '30d';
  onTimeWindowChange: (window: '7d' | '14d' | '30d') => void;
}

const TIME_OPTIONS: Array<{ value: CommunityFiltersProps['timeWindow']; label: string }> = [
  { value: '7d', label: 'Last 7 days' },
  { value: '14d', label: 'Last 14 days' },
  { value: '30d', label: 'Last 30 days' },
];

export default function CommunityFilters({ timeWindow, onTimeWindowChange }: CommunityFiltersProps) {
  return (
    <div className="flex flex-wrap items-center gap-3" aria-label="Community filters">
      <div className="flex items-center gap-2">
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
