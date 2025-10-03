import { useEffect, useState } from 'react';
import { getLeaderboard } from '../../services/communityApiService';
import type { LeaderboardEntry } from '../../types/community';

export default function Leaderboard() {
  const [items, setItems] = useState<LeaderboardEntry[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const data = await getLeaderboard({ limit: 10 });
        setItems(data);
      } catch {
        setError('Failed to load leaderboard');
      }
    })();
  }, []);

  if (error) return <div className="text-red-600 text-sm">{error}</div>;
  return (
    <div className="border rounded p-3">
      <div className="font-semibold mb-2">Leaderboard</div>
      <ol className="space-y-1">
        {items.map((it, idx) => (
          <li key={it.userId} className="flex items-center justify-between">
            <span className="text-gray-700">#{idx + 1} • {it.userId.slice(0, 8)}</span>
            <span className="font-medium">{it.score}</span>
          </li>
        ))}
        {items.length === 0 && <li className="text-sm text-gray-500">No data yet.</li>}
      </ol>
    </div>
  );
}
