import { useEffect, useMemo, useState } from 'react';
import { getTrending } from '../../services/communityApiService';
import type { CommunityActivity } from '../../types/community';
import { Card, CardBody, CardHeader } from '../Common/ui/Card';
import { Skeleton } from '../Common/ui/Skeleton';
import { EmptyState } from '../Common/ui/EmptyState';
import { ErrorCallout } from '../Common/ui/ErrorCallout';
import { Link } from 'react-router-dom';
import type { DiscoveryFilter } from './RecipeDiscoveryFilters';

const activityLabels: Record<string, string> = {
  review_created: 'New review',
  recipe_shared: 'Shared recipe',
  achievement_earned: 'Achievement',
  helpful_vote_given: 'Helpful vote',
};

interface TrendingRecipesProps {
  filter: DiscoveryFilter;
}

export default function TrendingRecipes({ filter }: TrendingRecipesProps) {
  const [items, setItems] = useState<CommunityActivity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        setItems(await getTrending({ limit: 15 }));
      } catch (err) {
        console.error(err);
        setError('Failed to load trending recipes');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const filtered = useMemo(() => {
    if (filter === 'all') return items;
    if (filter === 'recipes') return items.filter(item => item.resourceType === 'recipe');
    if (filter === 'reviews') return items.filter(item => item.activityType === 'review_created');
    if (filter === 'shares') return items.filter(item => item.activityType === 'recipe_shared');
    return items;
  }, [items, filter]);

  if (error) return <ErrorCallout message={error} />;

  return (
    <Card role="region" ariaLabel="Trending recipes">
      <CardHeader title="Trending highlights" />
      <CardBody>
        {loading && <Skeleton className="h-24 w-full" />}
        {!loading && filtered.length === 0 && (
          <EmptyState title="No trending items yet." subtitle="Check back soon for fresh community favorites." />
        )}
        {!loading && filtered.length > 0 && (
          <ul className="space-y-3">
            {filtered.slice(0, 6).map(activity => {
              const meta = activity.metadata as Record<string, unknown> | undefined;
              const metaTitle = typeof meta?.title === 'string' ? meta.title : undefined;
              const displayTitle = metaTitle ?? activity.resourceType ?? activity.activityType.replace(/_/g, ' ');
              return (
                <li key={activity.id} className="rounded-2xl border border-gray-100 p-3 bg-white/70">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-semibold text-gray-800">{displayTitle}</p>
                      <p className="text-xs text-gray-500">{activityLabels[activity.activityType] ?? 'Community activity'} • {new Date(activity.createdAt || '').toLocaleDateString()}</p>
                    </div>
                    {activity.resourceId && activity.resourceType === 'recipe' && (
                      <Link to={`/recipes/${activity.resourceId}`} className="text-xs font-semibold text-emerald-600 hover:text-emerald-700">
                        View recipe
                      </Link>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </CardBody>
    </Card>
  );
}
