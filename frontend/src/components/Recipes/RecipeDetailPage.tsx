import { useParams, Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { Clock, Users, Leaf, ChefHat, ArrowLeft, Star, Zap, Globe2 } from 'lucide-react';
import { Card, CardBody, CardHeader } from '../Common/ui/Card';
import { Skeleton } from '../Common/ui/Skeleton';
import ReviewCard from '../Community/ReviewCard';
import SocialShareButtons from '../shared/SocialShareButtons';
import { getRecipeStats } from '../../services/communityApiService';
import api from '../../services/api';
import type { Recipe } from '../../types/dashboard';
import type { RecipeStats } from '../../types/community';
import SeoTags from '../shared/SeoTags';
import type { ShareData } from '../../services/socialSharingService';

interface Review {
  id: string;
  userId: string;
  recipeId: string;
  rating: number;
  comment?: string;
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

  // Signal prerender readiness when the recipe has loaded
  useEffect(() => {
    if (typeof window !== 'undefined') {
      if (recipe) {
        (window as any).prerenderReady = true;
        try { document.dispatchEvent(new Event('prerender-ready')); } catch {}
      } else {
        (window as any).prerenderReady = false;
      }
    }
  }, [recipe]);

  // Prepare share data for the recipe
  const getShareData = (): ShareData | null => {
    if (!recipe) return null;
    
    const description = recipe.description || 
      `Check out this delicious ${recipe.title} recipe! Sustainability score: ${recipe.sustainabilityScore}/100. ${recipe.instructions ? recipe.instructions.substring(0, 100) + '...' : ''}`;
    
    return {
      title: recipe.title,
      description,
      url: `${window.location.origin}/recipes/${recipe.id}`,
      ogUrl: `${window.location.origin.replace(/\/$/, '')}/share/${recipe.id}`,
      image: recipe.imageUrl || undefined
    };
  };

  if (loading) return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="space-y-8">
          <Skeleton className="h-80 w-full rounded-2xl" />
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-6">
              <Skeleton className="h-8 w-3/4" />
              <Skeleton className="h-32 w-full" />
              <Skeleton className="h-48 w-full" />
            </div>
            <div className="space-y-6">
              <Skeleton className="h-32 w-full" />
              <Skeleton className="h-24 w-full" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  if (error || !recipe) return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Card className="bg-white/80 backdrop-blur-sm shadow-xl border-0">
          <CardBody className="text-center py-20">
            <ChefHat className="h-20 w-20 text-gray-300 mx-auto mb-6" />
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Recipe Not Found</h2>
            <p className="text-gray-600 mb-8 max-w-md mx-auto">{error || 'The recipe you\'re looking for doesn\'t exist.'}</p>
            <Link
              to="/community-recipes"
              className="inline-flex items-center space-x-2 px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
            >
              <ArrowLeft className="h-5 w-5" />
              <span>Back to Recipesw</span>
            </Link>
          </CardBody>
        </Card>
      </div>
    </div>
  );

  const shareData = getShareData();


  return (
    <div className="min-h-screen bg-gray-50" {...(recipe ? { 'data-prerender-ready': '' } : {})}>
      {/* SEO Tags for social sharing */}
      {recipe && (
        <SeoTags
          title={recipe.title}
          description={recipe.description || `Check out this delicious ${recipe.title} recipe! Sustainability score: ${recipe.sustainabilityScore}/100. ${recipe.instructions ? recipe.instructions.substring(0, 100) + '...' : ''}`}
          image={recipe.imageUrl}
          url={`/recipes/${recipe.id}`}
          keywords={`recipe, ${recipe.title}, sustainable food, cooking, nutrition`}
        />
      )}
      {/* Hero Section with Image */}
      <div className="relative h-64 sm:h-72 md:h-80 bg-gradient-to-br from-green-100 to-emerald-100 overflow-hidden">
        {recipe.imageUrl ? (
          <>
            <img
              src={recipe.imageUrl}
              alt={recipe.title}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />
          </>
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-green-400 to-emerald-500">
            <ChefHat className="h-24 w-24 text-white/80" />
          </div>
        )}

        {/* Overlay Content */}
        <div className="absolute inset-0 flex items-end">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 w-full pb-6 sm:pb-8 flex flex-col sm:flex-row sm:justify-between sm:items-end gap-4">
            <div className="w-full sm:w-auto">
              <Link
                to="/community-recipes"
                className="inline-flex items-center space-x-2 px-3 py-2 bg-white/10 hover:bg-white/20 rounded-lg transition-colors text-white mb-4"
              >
                <ArrowLeft className="h-4 w-4" />
                <span className="text-sm font-medium">Back to Recipes</span>
              </Link>
              <h1 className="text-2xl sm:text-4xl font-bold text-white mb-2 leading-snug break-words">{recipe.title}</h1>
            </div>

            {/* Share Button */}
            <div className="self-start sm:self-auto">
              <SocialShareButtons 
                shareData={shareData} 
                className="" 
              />
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
          {/* Left Column - Main Content */}
          <div className="lg:col-span-2 space-y-8">
            {/* Recipe Stats */}
            <Card className="bg-white/80 backdrop-blur-sm shadow-xl border-0">
              <CardBody>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-6">
                  {recipe.prepTime && (
                    <div className="text-center p-4 bg-blue-50 rounded-xl">
                      <Clock className="h-8 w-8 text-blue-600 mx-auto mb-2" />
                      <div className="font-bold text-blue-700 text-lg">{recipe.prepTime}m</div>
                      <div className="text-blue-600 text-sm">Prep Time</div>
                    </div>
                  )}

                  <div className="text-center p-4 bg-green-50 rounded-xl">
                    <Leaf className="h-8 w-8 text-green-600 mx-auto mb-2" />
                    <div className="font-bold text-green-700 text-lg">{recipe.sustainabilityScore}/100</div>
                    <div className="text-green-600 text-sm">Sustainability</div>
                  </div>

                  {recipe.nutritionInfo?.calories && (
                    <div className="text-center p-4 bg-orange-50 rounded-xl">
                      <Zap className="h-8 w-8 text-orange-600 mx-auto mb-2" />
                      <div className="font-bold text-orange-700 text-lg">{Math.round(recipe.nutritionInfo.calories)}</div>
                      <div className="text-orange-600 text-sm">Calories</div>
                    </div>
                  )}

                  {stats && (
                    <div className="text-center p-4 bg-yellow-50 rounded-xl">
                      <Star className="h-8 w-8 text-yellow-600 mx-auto mb-2" />
                      <div className="font-bold text-yellow-700 text-lg">{stats.averageRating.toFixed(1)}</div>
                      <div className="text-yellow-600 text-sm">Rating</div>
                    </div>
                  )}
                </div>
              </CardBody>
            </Card>

            {/* Nutrition Details */}
            {recipe.nutritionInfo && (
              <Card className="bg-white/80 backdrop-blur-sm shadow-xl border-0">
                <CardHeader title={
                  <div className="flex items-center space-x-3">
                    <Zap className="h-6 w-6 text-green-600" />
                    <h2 className="text-xl font-bold text-gray-900">Nutrition Information</h2>
                  </div>
                } />
                <CardBody>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
                    <div className="text-center p-3 bg-blue-50 rounded-lg">
                      <div className="font-bold text-blue-700 text-lg">{recipe.nutritionInfo.protein || 0}g</div>
                      <div className="text-blue-600 text-sm">Protein</div>
                    </div>
                    <div className="text-center p-3 bg-yellow-50 rounded-lg">
                      <div className="font-bold text-yellow-700 text-lg">{recipe.nutritionInfo.carbohydrates || 0}g</div>
                      <div className="text-yellow-600 text-sm">Carbs</div>
                    </div>
                    <div className="text-center p-3 bg-red-50 rounded-lg">
                      <div className="font-bold text-red-700 text-lg">{recipe.nutritionInfo.fat || 0}g</div>
                      <div className="text-red-600 text-sm">Fat</div>
                    </div>
                    <div className="text-center p-3 bg-green-50 rounded-lg">
                      <div className="font-bold text-green-700 text-lg">{recipe.nutritionInfo.fiber || 0}g</div>
                      <div className="text-green-600 text-sm">Fiber</div>
                    </div>
                  </div>
                </CardBody>
              </Card>
            )}

            {/* Ingredients */}
            <Card className="bg-white/80 backdrop-blur-sm shadow-xl border-0">
              <CardHeader title={
                <div className="flex items-center space-x-3">
                  <ChefHat className="h-6 w-6 text-green-600" />
                  <h2 className="text-xl font-bold text-gray-900">Ingredients</h2>
                </div>
              } />
              <CardBody>
                <div className="grid gap-3">
                  {recipe.ingredients?.map((ing, idx) => (
                    <div key={idx} className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                      <div className="w-6 h-6 bg-green-600 rounded-full flex items-center justify-center text-white text-sm font-bold">
                        {idx + 1}
                      </div>
                      <span className="text-gray-800 font-medium">
                        {typeof ing === 'string' ? ing : ing.name}
                      </span>
                    </div>
                  ))}
                </div>
              </CardBody>
            </Card>

            {/* Instructions */}
            {recipe.instructions && (
              <Card className="bg-white/80 backdrop-blur-sm shadow-xl border-0">
                <CardHeader title={
                  <div className="flex items-center space-x-3">
                    <Globe2 className="h-6 w-6 text-green-600" />
                    <h2 className="text-xl font-bold text-gray-900">Instructions</h2>
                  </div>
                } />
                <CardBody>
                  <div className="prose max-w-none">
                    <div className="text-gray-700 leading-relaxed whitespace-pre-wrap bg-gray-50 p-6 rounded-xl">
                      {recipe.instructions}
                    </div>
                  </div>
                </CardBody>
              </Card>
            )}
          </div>

          {/* Right Column - Sidebar */}
          <div className="space-y-8">
            {/* Community Stats */}
            {stats && (
              <Card className="bg-white/80 backdrop-blur-sm shadow-xl border-0">
                <CardHeader title={
                  <div className="flex items-center space-x-3">
                    <Users className="h-5 w-5 text-green-600" />
                    <h3 className="font-bold text-gray-900">Community Stats</h3>
                  </div>
                } />
                <CardBody>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between p-3 bg-yellow-50 rounded-lg">
                      <div className="flex items-center space-x-2 text-yellow-700 font-semibold">
                        <Star className="h-5 w-5" />
                        <span>Average Rating</span>
                      </div>
                      <span>{stats.averageRating.toFixed(1)}</span>
                    </div>
                    <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
                      <div className="flex items-center space-x-2 text-blue-700 font-semibold">
                        <Users className="h-5 w-5" />
                        <span>Number of Reviews</span>
                      </div>
                      <span>{stats.reviewCount}</span>
                    </div>
                    <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
                      <div className="flex items-center space-x-2 text-green-700 font-semibold">
                        <Globe2 className="h-5 w-5" />
                        <span>Unique Reviewers</span>
                      </div>
                      {/* <span>{stats.uniqueReviewers}</span> */}
                    </div>
                  </div>
                </CardBody>
              </Card>
            )}

            {/* Reviews */}
            <Card className="bg-white/80 backdrop-blur-sm shadow-xl border-0">
              <CardHeader title={
                <div className="flex items-center space-x-3">
                  <Users className="h-5 w-5 text-green-600" />
                  <h3 className="font-bold text-gray-900">Reviews</h3>
                </div>
              } />
              <CardBody className="space-y-4">
                {reviews.length === 0 && (
                  <p className="text-gray-600">No reviews yet. Be the first to review!</p>
                )}
                {reviews.map((review) => (
                  <ReviewCard key={review.id} review={review} />
                ))}
              </CardBody>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
