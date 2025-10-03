import { useEffect, useState } from 'react';
import { getLeaderboard } from '../../services/communityApiService';
import type { LeaderboardEntry } from '../../types/community';
import { ErrorCallout } from '../Common/ui/ErrorCallout';
import LeaderboardCard from './LeaderboardCard';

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
  return <LeaderboardCard items={items} loading={loading} />;
}
