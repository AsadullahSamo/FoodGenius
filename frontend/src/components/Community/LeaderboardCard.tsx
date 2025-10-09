import type { LeaderboardEntry } from '../../types/community';
import { Card, CardBody, CardHeader } from '../Common/ui/Card';
import { EmptyState } from '../Common/ui/EmptyState';
import { Skeleton } from '../Common/ui/Skeleton';

interface LeaderboardCardProps {
  items: LeaderboardEntry[];
  loading?: boolean;
  title?: string;
  description?: string;
}

const PLACE_CLASSES = ['bg-yellow-100 text-yellow-800', 'bg-gray-100 text-gray-700', 'bg-orange-100 text-orange-700'];

export default function LeaderboardCard({ items, loading, title = 'Leaderboard', description }: LeaderboardCardProps) {
  const top = Math.max(1, ...(items || []).map(i => Math.round(i.score || 0)));
  return (
    <Card role="region" ariaLabel="Leaderboard">
      <CardHeader
        title={
          <div>
            <span>{title}</span>
            {description && <p className="text-xs font-normal text-gray-500">{description}</p>}
          </div>
        }
      />
      <CardBody>
        {loading && <Skeleton className="h-24 w-full" />}
        {!loading && items.length === 0 && <EmptyState title="No leaders yet." />}
        {!loading && items.length > 0 && (
          <ol className="space-y-3" aria-live="polite">
            {items.map((entry, idx) => {
              const label = entry.displayName?.trim() || entry.userId.slice(0, 8);
              const chipClass = idx < PLACE_CLASSES.length ? PLACE_CLASSES[idx] : 'bg-gray-100 text-gray-600';
              const score = Math.round(entry.score || 0);
              const pct = Math.max(5, Math.round((score / top) * 100));
              const initial = (label.trim()[0] || 'U').toUpperCase();
              return (
                <li key={entry.userId} className="flex items-center gap-3 rounded-xl border border-gray-100 p-3">
                  <span className={`inline-flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold ${chipClass}`}>#{idx + 1}</span>
                  <div className="w-9 h-9 rounded-full bg-gradient-to-br from-green-400 to-emerald-500 flex items-center justify-center text-white font-bold">
                    {initial}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-sm font-semibold text-gray-800 truncate">{label}</p>
                      <span className="text-sm font-semibold text-emerald-700">{score}</span>
                    </div>
                    <div className="mt-2 h-1.5 w-full bg-gray-100 rounded-full overflow-hidden">
                      <div className="h-full bg-emerald-500" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </CardBody>
    </Card>
  );
}
