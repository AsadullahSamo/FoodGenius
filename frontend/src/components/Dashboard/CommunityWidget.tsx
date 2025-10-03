import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getTrending, getLeaderboard } from '../../services/communityApiService';
import type { CommunityActivity, LeaderboardEntry } from '../../types/community';
import { Card, CardBody, CardHeader } from '../Common/ui/Card';
import { Button } from '../Common/ui/Button';
import { ErrorCallout } from '../Common/ui/ErrorCallout';
import { Skeleton } from '../Common/ui/Skeleton';

export default function CommunityWidget() {
  const [trending, setTrending] = useState<CommunityActivity[]>([]);
  const [leaders, setLeaders] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const [t, l] = await Promise.all([
          getTrending({ limit: 5 }),
          getLeaderboard({ limit: 5 })
        ]);
        setTrending(t);
        setLeaders(l);
      } catch {
        setError('Failed to load community snapshot');
      } finally { setLoading(false); }
    })();
  }, []);

  return (
    <Card role="region" ariaLabel="Community snapshot">
      <CardHeader
        title={<span className="text-xl">Community</span>}
        actions={(
          <div className="flex items-center gap-2">
            <Link to="/community"><Button variant="primary">Open</Button></Link>
            <Link to="/achievements"><Button>Achievements</Button></Link>
          </div>
        )}
      />
      <CardBody>
        {loading && <Skeleton className="h-24 w-full" />}
        {error && <ErrorCallout message={error} />}
        {!loading && !error && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div>
              <div className="text-sm font-semibold text-gray-700 mb-2">Trending</div>
              <ul className="space-y-1">
                {trending.slice(0,3).map((it) => (
                  <li key={it.id} className="text-sm text-gray-700 flex items-center justify-between">
                    <span>{it.activityType.replace('_', ' ')} • {it.userId.slice(0,8)}</span>
                    {it.createdAt && <span className="text-xs text-gray-400">{new Date(it.createdAt).toLocaleDateString()}</span>}
                  </li>
                ))}
                {trending.length === 0 && <li className="text-sm text-gray-500">No activity yet.</li>}
              </ul>
            </div>
            <div>
              <div className="text-sm font-semibold text-gray-700 mb-2">Leaderboard</div>
              <ol className="space-y-1">
                {leaders.slice(0,3).map((u, idx) => {
                  const label = (u.displayName && u.displayName.trim()) || u.userId.slice(0,8);
                  return (
                    <li key={u.userId} className="text-sm text-gray-700 flex items-center justify-between">
                      <span>#{idx + 1} • {label}</span>
                      <span className="font-medium">{u.score}</span>
                    </li>
                  );
                })}
                {leaders.length === 0 && <li className="text-sm text-gray-500">No leaders yet.</li>}
              </ol>
            </div>
          </div>
        )}
      </CardBody>
    </Card>
  );
}
