import { useEffect, useState } from 'react';
import { getRecipeStats } from '../../services/communityApiService';
import type { RecipeStats } from '../../types/community';
import { Card, CardBody } from '../Common/ui/Card';
import { ErrorCallout } from '../Common/ui/ErrorCallout';
import { Skeleton } from '../Common/ui/Skeleton';
import { StatTile } from '../Common/ui/StatTile';

export default function RecipeStatsWidget({ recipeId }: { recipeId: string }) {
  const [stats, setStats] = useState<RecipeStats | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const data = await getRecipeStats(recipeId);
        setStats(data);
      } catch {
        setError('Failed to load stats');
      }
    })();
  }, [recipeId]);

  if (error) return <ErrorCallout message={error} />;
  if (!stats) return <Skeleton className="h-16 w-full" />;
  return (
    <Card role="region" ariaLabel="Recipe stats">
      <CardBody>
        <div className="grid grid-cols-4 gap-2">
          <StatTile label="Reviews" value={stats.reviewCount} />
          <StatTile label="Avg Rating" value={stats.averageRating} />
          <StatTile label="Helpful" value={stats.helpfulVotes} />
          <StatTile label="Shares" value={stats.shareCount} />
        </div>
      </CardBody>
    </Card>
  );
}
