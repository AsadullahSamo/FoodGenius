import { useEffect, useMemo, useState } from 'react';
import { listAchievements } from '../../services/achievementsService';
import AchievementBadge from './AchievementBadge';
import type { Achievement } from '../../types/achievements';

const ORDER = ['first_review','reviews_5','reviews_10','reviews_25','first_share','shares_5','shares_10','shares_25'];

export default function AchievementsPage() {
  const [items, setItems] = useState<Achievement[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const data = await listAchievements();
        setItems(data);
      } catch {
        setError('Failed to load achievements');
      } finally { setLoading(false); }
    })();
  }, []);

  const progress = useMemo(() => {
    const set = new Set(items.map(i => i.achievementType));
    const total = ORDER.length;
    const earned = ORDER.filter(k => set.has(k)).length;
    return { earned, total, percent: Math.round((earned/total)*100) };
  }, [items]);

  if (loading) return <div className="p-4">Loading achievements…</div>;
  if (error) return <div className="p-4 text-red-600">{error}</div>;

  return (
    <div className="p-4 space-y-4">
      <div>
        <h1 className="text-xl font-semibold">Achievements</h1>
        <div className="text-sm text-gray-600">Progress: {progress.earned}/{progress.total} ({progress.percent}%)</div>
        <div className="w-full bg-gray-200 h-2 rounded mt-2">
          <div className="bg-green-600 h-2 rounded" style={{ width: `${progress.percent}%` }} />
        </div>
      </div>
      <div>
        {items.length === 0 && <div className="text-sm text-gray-500">No achievements yet.</div>}
        <div className="flex flex-wrap">
          {items.sort((a,b) => ORDER.indexOf(a.achievementType) - ORDER.indexOf(b.achievementType)).map(a => (
            <AchievementBadge key={a.id} a={a} />
          ))}
        </div>
      </div>
    </div>
  );
}
