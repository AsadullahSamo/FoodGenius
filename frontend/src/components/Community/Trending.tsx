import { useEffect, useState } from 'react';
import { getTrending } from '../../services/communityApiService';
import type { CommunityActivity } from '../../types/community';
import { Card, CardBody, CardHeader } from '../Common/ui/Card';
import { EmptyState } from '../Common/ui/EmptyState';
import { ErrorCallout } from '../Common/ui/ErrorCallout';
import { Skeleton } from '../Common/ui/Skeleton';

export default function Trending({ limit = 10 }: { limit?: number }) {
  const [items, setItems] = useState<CommunityActivity[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    (async () => {
      try {
        setItems(await getTrending({ limit }));
      } catch {
        setError('Failed to load trending');
      } finally { setLoading(false); }
    })();
  }, [limit]);
  if (error) return <ErrorCallout message={error} />;
  return (
    <Card role="region" ariaLabel="Trending">
      <CardHeader title={<span>Trending</span>} />
      <CardBody>
        {loading && <Skeleton className="h-20 w-full" />}
        {!loading && items.length === 0 && <EmptyState title="No trending activity." />}
        {!loading && items.length > 0 && (
          <ul className="space-y-2">
            {items.map(it => (
              <li key={it.id} className="text-sm flex items-center justify-between">
                <div className="text-gray-700">
                  {it.activityType.replace('_',' ')} • {it.userId.slice(0,8)}
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardBody>
    </Card>
  );
}
