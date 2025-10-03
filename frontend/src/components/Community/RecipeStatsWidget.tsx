import { useEffect, useState } from 'react';
import { getRecipeStats } from '../../services/communityApiService';
import type { RecipeStats } from '../../types/community';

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

  if (error) return <div className="text-red-600 text-sm">{error}</div>;
  if (!stats) return <div className="text-sm text-gray-500">Loading stats…</div>;
  return (
    <div className="grid grid-cols-4 gap-2 text-center">
      <div className="p-2 bg-gray-50 rounded">
        <div className="text-xs text-gray-500">Reviews</div>
        <div className="font-semibold">{stats.reviewCount}</div>
      </div>
      <div className="p-2 bg-gray-50 rounded">
        <div className="text-xs text-gray-500">Avg Rating</div>
        <div className="font-semibold">{stats.averageRating}</div>
      </div>
      <div className="p-2 bg-gray-50 rounded">
        <div className="text-xs text-gray-500">Helpful</div>
        <div className="font-semibold">{stats.helpfulVotes}</div>
      </div>
      <div className="p-2 bg-gray-50 rounded">
        <div className="text-xs text-gray-500">Shares</div>
        <div className="font-semibold">{stats.shareCount}</div>
      </div>
    </div>
  );
}
