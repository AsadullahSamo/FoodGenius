type DiscoveryFilter = 'all' | 'recipes' | 'reviews' | 'shares';

interface RecipeDiscoveryFiltersProps {
  value: DiscoveryFilter;
  onChange: (value: DiscoveryFilter) => void;
}

const OPTIONS: Array<{ value: DiscoveryFilter; label: string; description: string }> = [
  { value: 'all', label: 'All', description: 'Everything trending' },
  { value: 'recipes', label: 'Recipes', description: 'Popular dishes' },
  { value: 'reviews', label: 'Reviews', description: 'What people say' },
  { value: 'shares', label: 'Shares', description: 'Most shared' },
];

export default function RecipeDiscoveryFilters({ value, onChange }: RecipeDiscoveryFiltersProps) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-4 space-y-3" role="radiogroup" aria-label="Trending filters">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-gray-800">Discovery filters</h3>
          <p className="text-xs text-gray-500">Tune the community highlights</p>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2">
        {OPTIONS.map(option => (
          <button
            key={option.value}
            role="radio"
            aria-checked={value === option.value}
            onClick={() => onChange(option.value)}
            className={`rounded-2xl border px-3 py-2 text-left text-sm transition focus:outline-none focus:ring-2 focus:ring-emerald-400 ${value === option.value ? 'border-emerald-400 bg-emerald-50 text-emerald-700 shadow-sm' : 'border-gray-200 text-gray-600 hover:border-gray-300'}`}
          >
            <span className="font-medium block">{option.label}</span>
            <span className="text-xs text-gray-500">{option.description}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

export type { DiscoveryFilter };
