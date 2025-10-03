import { useEffect, useState } from 'react';
import { getTrending } from '../../services/communityApiService';
import type { CommunityActivity } from '../../types/community';

export default function Trending({ limit = 10 }: { limit?: number }) {
  const [items, setItems] = useState<CommunityActivity[]>([]);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    (async () => {
      try { setItems(await getTrending({ limit })); } catch { setError('Failed to load trending'); }
    })();
  }, [limit]);
  if (error) return <div className="text-sm text-red-600">{error}</div>;
  return (
    <div className="border rounded p-3">
      <div className="font-semibold mb-2">Trending</div>
      {items.length === 0 && <div className="text-sm text-gray-500">No trending activity yet.</div>}
      <ul className="space-y-1">
        {items.map(it => (
          <li key={it.id} className="text-sm">{it.activityType} • {it.userId.slice(0,8)}</li>
        ))}
      </ul>
    </div>
  );
}
