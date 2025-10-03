import { useEffect, useMemo, useState } from 'react';
import { getFeed, follow as followApi, unfollow as unfollowApi } from '../../services/communityApiService';
import type { CommunityActivity } from '../../types/community';
import Leaderboard from './Leaderboard';
import ReviewCard from './ReviewCard';
import RecipeStatsWidget from './RecipeStatsWidget';
import { useToast } from '../../hooks/useToast';
import Trending from './Trending';
import { Button } from '../Common/ui/Button';
import { Card, CardBody, CardHeader } from '../Common/ui/Card';
import CommunityFilters from './CommunityFilters';
import RecipeDiscoveryFilters, { type DiscoveryFilter } from '../RecipeDiscovery/RecipeDiscoveryFilters';
import TrendingRecipes from '../RecipeDiscovery/TrendingRecipes';

export default function CommunityPage() {
  const [items, setItems] = useState<CommunityActivity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filterType, setFilterType] = useState<'all' | CommunityActivity['activityType']>('all');
  const [timeWindow, setTimeWindow] = useState<'7d' | '14d' | '30d'>('14d');
  const [discoveryFilter, setDiscoveryFilter] = useState<DiscoveryFilter>('recipes');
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
        <Card>
          <CardHeader
            title={<h1 className="text-xl font-semibold">Community Feed</h1>}
            actions={
              <CommunityFilters
                filterType={filterType}
                onFilterChange={(value) => setFilterType(value)}
                timeWindow={timeWindow}
                onTimeWindowChange={(value) => setTimeWindow(value)}
              />
            }
          />
        </Card>
        {filteredItems.length === 0 && <div className="text-sm text-gray-500">No recent activity yet.</div>}
        {filteredItems.map((it) => {
          const meta = (it.metadata || {}) as any;
          const isReview = it.activityType === 'review_created' && meta.reviewId;
          return (
            <Card key={it.id}>
              <CardBody className="space-y-3">
                <div className="flex items-center justify-between text-xs text-gray-500">
                  <span>{new Date(it.createdAt || '').toLocaleString()}</span>
                  <div className="space-x-2">
                    <Button variant="secondary" className="text-xs py-0.5" onClick={() => follow(it.userId)}>Follow</Button>
                    <Button variant="ghost" className="text-xs py-0.5" onClick={() => unfollow(it.userId)}>Unfollow</Button>
                  </div>
                </div>
                <div className="text-sm font-semibold text-gray-800 capitalize">{it.activityType.replace(/_/g, ' ')}</div>
                {it.resourceType && <div className="text-sm text-gray-500">{it.resourceType} • {it.resourceId}</div>}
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
              </CardBody>
            </Card>
          );
        })}
      </div>
      <div className="space-y-3" aria-label="Discovery">
        <RecipeDiscoveryFilters value={discoveryFilter} onChange={setDiscoveryFilter} />
        <TrendingRecipes filter={discoveryFilter} />
        <Trending limit={10} showFollow onFollow={(uid) => follow(uid)} />
        <Leaderboard />
      </div>
    </div>
  );
}