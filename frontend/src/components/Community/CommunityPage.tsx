import { useEffect, useMemo, useState } from 'react';
import { getFeed, follow as followApi, unfollow as unfollowApi } from '../../services/communityApiService';
import type { CommunityActivity } from '../../types/community';
import Leaderboard from './Leaderboard';
import ReviewCard from './ReviewCard';
import RecipeStatsWidget from './RecipeStatsWidget';
import { useToast } from '../../hooks/useToast';
import Trending from './Trending';
import { Button } from '../Common/ui/Button';

export default function CommunityPage() {
  const [items, setItems] = useState<CommunityActivity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filterType, setFilterType] = useState<'all' | CommunityActivity['activityType']>('all');
  const [timeWindow, setTimeWindow] = useState<'7d' | '14d' | '30d'>('14d');
  const { show } = useToast();

  useEffect(() => {
    (async () => {
      try {
  const [feed] = await Promise.all([getFeed()]);
  setItems(feed);
      } catch (e) {
        setError('Failed to load community feed');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const filteredItems = useMemo(() => {
    const typeFiltered = filterType === 'all' ? items : items.filter(i => i.activityType === filterType);
    // For now, timeWindow affects only labeling; backend already limits by recency. Could filter client-side by createdAt.
    return typeFiltered;
  }, [items, filterType, timeWindow]);

  const follow = async (userId: string) => {
    try {
      await followApi(userId);
      show('Following user', 'success');
    } catch {
      show('Failed to follow', 'error');
    }
  };
  const unfollow = async (userId: string) => {
    try {
      await unfollowApi(userId);
      show('Unfollowed user', 'success');
    } catch {
      show('Failed to unfollow', 'error');
    }
  };

  if (loading) return <div className="p-4" role="status" aria-live="polite">Loading community…</div>;
  if (error) return <div className="p-4 text-red-600">{error}</div>;
  return (
    <div className="p-4 grid grid-cols-1 md:grid-cols-3 gap-4" role="main" aria-label="Community">
      <div className="md:col-span-2 space-y-3">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-semibold">Community Feed</h1>
          <div className="flex items-center gap-2" aria-label="Filters">
            <select aria-label="Activity type filter" value={filterType} onChange={e => setFilterType(e.target.value as any)} className="border rounded px-2 py-1 text-sm">
              <option value="all">All</option>
              <option value="review_created">Reviews</option>
              <option value="recipe_shared">Shares</option>
              <option value="achievement_earned">Achievements</option>
              <option value="helpful_vote_given">Helpful votes</option>
            </select>
            <select aria-label="Time window" value={timeWindow} onChange={e => setTimeWindow(e.target.value as any)} className="border rounded px-2 py-1 text-sm">
              <option value="7d">Last 7d</option>
              <option value="14d">Last 14d</option>
              <option value="30d">Last 30d</option>
            </select>
          </div>
        </div>
        {filteredItems.length === 0 && <div className="text-sm text-gray-500">No recent activity yet.</div>}
        {filteredItems.map((it) => {
          const meta = (it.metadata || {}) as any;
          const isReview = it.activityType === 'review_created' && meta.reviewId;
          return (
            <div key={it.id} className="border rounded p-3 space-y-2">
              <div className="text-sm text-gray-600">{new Date(it.createdAt || '').toLocaleString()}</div>
              <div className="flex items-center justify-between">
                <div className="font-medium">{it.activityType}</div>
                <div className="space-x-2">
                  <Button variant="secondary" className="text-xs py-0.5" onClick={() => follow(it.userId)}>Follow</Button>
                  <Button variant="ghost" className="text-xs py-0.5" onClick={() => unfollow(it.userId)}>Unfollow</Button>
                </div>
              </div>
              {it.resourceType && <div className="text-sm">{it.resourceType} • {it.resourceId}</div>}
              {isReview ? (
                <ReviewCard
                  review={{
                    id: String(meta.reviewId),
                    userId: it.userId,
                    recipeId: String(it.resourceId || ''),
                    rating: Number(meta.rating || 0),
                    helpfulnessVotes: 0,
                    isModerated: false,
                    createdAt: it.createdAt,
                  }}
                />
              ) : null}
              {it.resourceType === 'recipe' && it.resourceId ? (
                <div className="pt-1">
                  <RecipeStatsWidget recipeId={String(it.resourceId)} />
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
      <div className="space-y-3" aria-label="Discovery">
        <Trending limit={10} showFollow onFollow={(uid) => follow(uid)} />
        <Leaderboard />
      </div>
    </div>
  );
}