import { useEffect, useState } from 'react';
import { getLeaderboard } from '../../services/communityApiService';
import type { LeaderboardEntry } from '../../types/community';
import { Card, CardBody, CardHeader } from '../Common/ui/Card';
import { ErrorCallout } from '../Common/ui/ErrorCallout';
import { EmptyState } from '../Common/ui/EmptyState';
import { Skeleton } from '../Common/ui/Skeleton';

export default function Leaderboard() {
  const [items, setItems] = useState<LeaderboardEntry[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const data = await getLeaderboard({ limit: 10 });
        setItems(data);
      } catch {
        setError('Failed to load leaderboard');
      } finally { setLoading(false); }
    })();
  }, []);

  if (error) return <ErrorCallout message={error} />;
  return (
    <Card role="region" ariaLabel="Leaderboard">
      <CardHeader title={<span>Leaderboard</span>} />
      <CardBody>
        {loading && <Skeleton className="h-20 w-full" />}
        {!loading && items.length === 0 && <EmptyState title="No leaders yet." />}
        {!loading && items.length > 0 && (
          <ol className="space-y-1">
            {items.map((it, idx) => {
              const label = it.displayName?.trim() || it.userId.slice(0, 8);
              return (
                <li key={it.userId} className="flex items-center justify-between">
                  <span className="text-gray-700">#{idx + 1} • {label}</span>
                  <span className="font-medium">{it.score}</span>
                </li>
              );
            })}
          </ol>
        )}
      </CardBody>
    </Card>
  );
}
