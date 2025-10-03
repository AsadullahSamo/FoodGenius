import { useEffect, useMemo, useState } from 'react';
import { listAchievements } from '../../services/achievementsService';
import AchievementBadge from './AchievementBadge';
import type { Achievement } from '../../types/achievements';
import { Card, CardBody, CardHeader } from '../Common/ui/Card';
import { Skeleton } from '../Common/ui/Skeleton';
import AchievementProgressBar from './AchievementProgressBar';
import AchievementShareModal from './AchievementShareModal';
import AchievementNotification from './AchievementNotification';
import { Button } from '../Common/ui/Button';

const ORDER = ['first_review','reviews_5','reviews_10','reviews_25','first_share','shares_5','shares_10','shares_25'];

export default function AchievementsPage() {
  const [items, setItems] = useState<Achievement[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [selectedAchievement, setSelectedAchievement] = useState<Achievement | null>(null);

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

  if (loading) return <Skeleton className="h-24 w-full" />;
  if (error) return <div className="p-4 text-red-600">{error}</div>;

  const newest = items[0];

  return (
    <div className="p-4 space-y-4">
      <Card>
        <CardHeader title={<span>Achievements</span>} />
        <CardBody className="space-y-4">
          {newest && <AchievementNotification achievement={newest} onShare={(achievement) => { setSelectedAchievement(achievement); setShareOpen(true); }} />}
          <AchievementProgressBar earned={progress.earned} total={progress.total} label="Overall progress" />
        </CardBody>
      </Card>
      <Card>
        <CardHeader title={<span>Your badges</span>} />
        <CardBody>
          {items.length === 0 && <div className="text-sm text-gray-500">No achievements yet.</div>}
          <div className="flex flex-wrap gap-2">
            {items.sort((a,b) => ORDER.indexOf(a.achievementType) - ORDER.indexOf(b.achievementType)).map(a => (
              <div key={a.id} className="flex flex-col items-center gap-2 p-2 rounded-xl border border-gray-100">
                <AchievementBadge a={a} />
                <Button variant="secondary" className="text-xs px-2 py-1" onClick={() => { setSelectedAchievement(a); setShareOpen(true); }}>Share</Button>
              </div>
            ))}
          </div>
        </CardBody>
      </Card>
      <AchievementShareModal open={shareOpen} achievement={selectedAchievement} onClose={() => { setShareOpen(false); setSelectedAchievement(null); }} />
    </div>
  );
}
