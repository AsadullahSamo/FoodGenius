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
          <ol className="space-y-2" aria-live="polite">
            {items.map((entry, idx) => {
              const label = entry.displayName?.trim() || entry.userId.slice(0, 8);
              const chipClass = idx < PLACE_CLASSES.length ? PLACE_CLASSES[idx] : 'bg-gray-100 text-gray-600';
              return (
                <li key={entry.userId} className="flex items-center justify-between rounded-xl border border-gray-100 px-3 py-2">
                  <div className="flex items-center gap-3">
                    <span className={`inline-flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold ${chipClass}`}>#{idx + 1}</span>
                    <div>
                      <p className="text-sm font-semibold text-gray-800">{label}</p>
                      {entry.avatarUrl && (
                        <p className="text-xs text-gray-500">{entry.avatarUrl}</p>
                      )}
                    </div>
                  </div>
                  <span className="text-sm font-semibold text-emerald-700">{entry.score}</span>
                </li>
              );
            })}
          </ol>
        )}
      </CardBody>
    </Card>
  );
}
