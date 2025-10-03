import { useEffect, useState } from 'react';
import { getTrending } from '../../services/communityApiService';
import type { CommunityActivity } from '../../types/community';
import { Card, CardBody, CardHeader } from '../Common/ui/Card';
import { EmptyState } from '../Common/ui/EmptyState';
import { ErrorCallout } from '../Common/ui/ErrorCallout';
import { Button } from '../Common/ui/Button';
import { Skeleton } from '../Common/ui/Skeleton';

export default function Trending({ limit = 10, showFollow = false, onFollow }: { limit?: number; showFollow?: boolean; onFollow?: (userId: string) => void }) {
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
                {showFollow && (
                  <Button variant="secondary" className="text-xs py-0.5" onClick={() => onFollow?.(it.userId)}>
                    Follow
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </CardBody>
    </Card>
  );
}
