import { useParams } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { Clock, Users, Leaf, ChefHat } from 'lucide-react';
import { Card, CardBody, CardHeader } from '../Common/ui/Card';
import { Skeleton } from '../Common/ui/Skeleton';
import ReviewCard from '../Community/ReviewCard';
import { getRecipeStats } from '../../services/communityApiService';
import api from '../../services/api';
import type { Recipe } from '../../types/dashboard';
import type { RecipeStats } from '../../types/community';

interface Review {
  id: string;
  userId: string;
  recipeId: string;
  rating: number;
  comment?: string;
  helpfulnessVotes?: number;
  isModerated?: boolean;
  createdAt?: string;
}

export default function RecipeDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [stats, setStats] = useState<RecipeStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    (async () => {
      try {
        const [recipeRes, reviewsRes, statsRes] = await Promise.all([
          api.get(`/recipes/${id}`),
          api.get(`/recipes/${id}/reviews`),
          getRecipeStats(id)
        ]);
        setRecipe(recipeRes.data.data);
        setReviews(reviewsRes.data.data || []);
        setStats(statsRes);
      } catch (err) {
        setError('Failed to load recipe details');
        console.error('Recipe detail error:', err);
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  if (loading) return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <Skeleton className="h-64 w-full" />
      <Skeleton className="h-8 w-3/4" />
      <Skeleton className="h-32 w-full" />
    </div>
  );

  if (error || !recipe) return (
    <div className="p-6 max-w-4xl mx-auto">
      <Card>
        <CardBody className="text-center py-12">
          <ChefHat className="h-16 w-16 text-gray-300 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Recipe Not Found</h2>
          <p className="text-gray-600">{error || 'The recipe you\'re looking for doesn\'t exist.'}</p>
        </CardBody>
      </Card>
    </div>
  );

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <Card>
        <CardHeader title={recipe.title} />
        <CardBody className="space-y-6">
          <div className="flex flex-wrap gap-4 text-sm text-gray-600">
            {recipe.prepTime && (
              <div className="flex items-center gap-1">
                <Clock className="h-4 w-4" />
                <span>{recipe.prepTime}m prep</span>
              </div>
            )}
            <div className="flex items-center gap-1">
              <Leaf className="h-4 w-4" />
              <span>{recipe.sustainabilityScore}/100 sustainability</span>
            </div>
            {recipe.nutritionInfo?.calories && (
              <div className="flex items-center gap-1">
                <Users className="h-4 w-4" />
                <span>{Math.round(recipe.nutritionInfo.calories)} cal</span>
              </div>
            )}
          </div>

          {stats && (
            <div className="bg-gray-50 rounded-lg p-4">
              <h3 className="font-medium text-gray-900 mb-2">Community Stats</h3>
              <div className="flex gap-6 text-sm">
                <span>⭐ {stats.averageRating.toFixed(1)} rating</span>
                <span>📝 {stats.reviewCount} reviews</span>
                <span>👍 {stats.helpfulVotes} helpful votes</span>
                <span>📤 {stats.shareCount} shares</span>
              </div>
            </div>
          )}

          <div>
            <h3 className="font-medium text-gray-900 mb-2">Ingredients</h3>
            <ul className="list-disc list-inside space-y-1">
              {recipe.ingredients?.map((ing, idx) => (
                <li key={idx} className="text-gray-700">
                  {typeof ing === 'string' ? ing : ing.name}
                </li>
              ))}
            </ul>
          </div>

          {recipe.instructions && (
            <div>
              <h3 className="font-medium text-gray-900 mb-2">Instructions</h3>
              <p className="text-gray-700 whitespace-pre-wrap">{recipe.instructions}</p>
            </div>
          )}
        </CardBody>
      </Card>

      <Card>
        <CardHeader title={`Reviews (${reviews.length})`} />
        <CardBody>
          {reviews.length === 0 ? (
            <p className="text-gray-500 text-center py-8">No reviews yet. Be the first to review!</p>
          ) : (
            <div className="space-y-4">
              {reviews.map(review => (
                <ReviewCard key={review.id} review={review} />
              ))}
            </div>
          )}
        </CardBody>
      </Card>
    </div>
  );
}