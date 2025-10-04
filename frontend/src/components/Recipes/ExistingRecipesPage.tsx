import React, { useState, useEffect } from 'react';
import { ChefHat, Loader2, Clock, Leaf, Share2, Calendar, RefreshCw } from 'lucide-react';
import { Link } from 'react-router-dom';
import existingRecipesService from '../../services/existingRecipesService';
import type { Recipe } from '../../types/dashboard';
import useAuthStore from '../../stores/authStore';
import { useToast } from '../../hooks/useToast';

interface RecipeUsageStats {
  usageCount: number;
  lastUsed: string | null;
}

const ExistingRecipesPage: React.FC = () => {
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [usageStats, setUsageStats] = useState<Record<string, RecipeUsageStats>>({});
  const [loadingStats, setLoadingStats] = useState<string[]>([]);
  const { user } = useAuthStore();
  const { show: showToast } = useToast();

  const loadRecipes = async () => {
    try {
      setLoading(true);
      setError(null);
      const existingRecipes = await existingRecipesService.getExistingRecipes();
      setRecipes(existingRecipes);

      // Load usage stats for each recipe
      const statsPromises = existingRecipes.map(async (recipe) => {
        setLoadingStats(prev => [...prev, recipe.id]);
        try {
          const stats = await existingRecipesService.getRecipeUsageStats(recipe.id);
          return { recipeId: recipe.id, stats };
        } catch (error) {
          console.error(`Failed to load stats for recipe ${recipe.id}:`, error);
          return { recipeId: recipe.id, stats: { usageCount: 0, lastUsed: null } };
        } finally {
          setLoadingStats(prev => prev.filter(id => id !== recipe.id));
        }
      });

      const results = await Promise.all(statsPromises);
      const statsMap: Record<string, RecipeUsageStats> = {};
      results.forEach(({ recipeId, stats }) => {
        statsMap[recipeId] = stats;
      });
      setUsageStats(statsMap);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load existing recipes');
      console.error('Error loading existing recipes:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRecipes();
  }, []);

  const handleShareRecipe = async (recipe: Recipe) => {
    if (!user) return;

    try {
      // Use Web Share API if available
      if (navigator.share) {
        await navigator.share({
          title: recipe.title,
          text: `Check out this delicious ${recipe.title}! 🍽️ Sustainability score: ${recipe.sustainabilityScore}/100 🌱`,
          url: window.location.origin + `/recipes/${recipe.id}`
        });
        showToast('Recipe shared successfully! 🎉', 'success');
      } else {
        // Fallback to copying URL to clipboard
        const url = window.location.origin + `/recipes/${recipe.id}`;
        await navigator.clipboard.writeText(url);
        showToast('Recipe URL copied to clipboard!', 'info');
      }
    } catch (error) {
      console.error('Failed to share recipe:', error);
      showToast('Failed to share recipe. Please try again.', 'error');
    }
  };

  const formatLastUsed = (lastUsed: string | null): string => {
    if (!lastUsed) return 'Never used';
    
    const date = new Date(lastUsed);
    const now = new Date();
    const diffInDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
    
    if (diffInDays === 0) return 'Today';
    if (diffInDays === 1) return 'Yesterday';
    if (diffInDays < 7) return `${diffInDays} days ago`;
    if (diffInDays < 30) return `${Math.floor(diffInDays / 7)} weeks ago`;
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <header className="bg-white shadow-sm border-b border-gray-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-center py-4">
              <div className="flex items-center space-x-3">
                <ChefHat className="h-8 w-8 text-green-600" />
                <div>
                  <h1 className="text-2xl font-bold text-gray-900">My Existing Recipes</h1>
                  <p className="text-sm text-gray-600">Recipes from your meal plans</p>
                </div>
              </div>
            </div>
          </div>
        </header>

        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-green-600" />
            <span className="ml-3 text-gray-600">Loading your recipes...</span>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center space-x-3">
              <ChefHat className="h-8 w-8 text-green-600" />
              <div>
                <h1 className="text-2xl font-bold text-gray-900">My Existing Recipes</h1>
                <p className="text-sm text-gray-600">
                  {recipes.length === 0 ? 'No recipes found' : `${recipes.length} recipe${recipes.length !== 1 ? 's' : ''} from your meal plans`}
                </p>
              </div>
            </div>
            
            <div className="flex items-center space-x-3">
              <button
                onClick={loadRecipes}
                disabled={loading}
                className="flex items-center space-x-2 px-4 py-2 text-green-700 bg-green-50 border border-green-200 rounded-lg hover:bg-green-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                <span>Refresh</span>
              </button>
              
              <Link
                to="/dashboard"
                className="flex items-center space-x-2 px-4 py-2 text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                <span>Back to Dashboard</span>
              </Link>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {error ? (
          <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center">
            <div className="text-red-600 mb-4">
              <ChefHat className="h-12 w-12 mx-auto mb-2" />
              <h2 className="text-lg font-semibold">Error loading recipes</h2>
              <p>{error}</p>
            </div>
            <button
              onClick={loadRecipes}
              className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
            >
              Try Again
            </button>
          </div>
        ) : recipes.length === 0 ? (
          <div className="text-center py-12">
            <ChefHat className="h-16 w-16 text-gray-300 mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-gray-700 mb-2">No existing recipes found</h2>
            <p className="text-gray-500 mb-6 max-w-md mx-auto">
              Start planning meals to build your collection of favorite recipes that you can easily share with others!
            </p>
            <Link
              to="/dashboard"
              className="inline-flex items-center space-x-2 px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
            >
              <ChefHat className="h-5 w-5" />
              <span>Plan Your First Meal</span>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {recipes.map((recipe) => {
              const stats = usageStats[recipe.id];
              const loadingRecipeStats = loadingStats.includes(recipe.id);
              
              return (
                <div
                  key={recipe.id}
                  className="bg-white rounded-xl shadow-md hover:shadow-lg transition-all duration-300 overflow-hidden group"
                >
                  {/* Recipe Image */}
                  <div className="relative h-48 bg-gray-100 overflow-hidden">
                    {recipe.imageUrl ? (
                      <img
                        src={recipe.imageUrl}
                        alt={recipe.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-green-100 to-emerald-100">
                        <ChefHat className="h-12 w-12 text-green-400" />
                      </div>
                    )}
                    
                    {/* Share Button Overlay */}
                    <div className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                      <button 
                        onClick={() => handleShareRecipe(recipe)}
                        className="p-2 bg-white/90 backdrop-blur-sm rounded-full shadow-lg hover:bg-white transition-colors"
                      >
                        <Share2 className="h-4 w-4 text-green-600" />
                      </button>
                    </div>
                  </div>

                  {/* Recipe Content */}
                  <div className="p-5">
                    <div className="mb-3">
                      <h3 className="text-lg font-semibold text-gray-900 mb-2 line-clamp-2">
                        {recipe.title}
                      </h3>
                      
                      {/* Recipe Stats */}
                      <div className="flex items-center space-x-4 text-sm text-gray-600 mb-3">
                        {recipe.prepTime && (
                          <div className="flex items-center space-x-1">
                            <Clock className="h-4 w-4" />
                            <span>{recipe.prepTime}m</span>
                          </div>
                        )}
                        
                        <div className="flex items-center space-x-1">
                          <Leaf className="h-4 w-4 text-green-500" />
                          <span>{recipe.sustainabilityScore}/100</span>
                        </div>

                        {recipe.nutritionInfo?.calories && (
                          <div className="flex items-center space-x-1">
                            <span className="text-orange-500">🔥</span>
                            <span>{Math.round(recipe.nutritionInfo.calories)} cal</span>
                          </div>
                        )}
                      </div>

                      {/* Usage Statistics */}
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-gray-500">Usage in meal plans:</span>
                          {loadingRecipeStats ? (
                            <div className="flex items-center space-x-1">
                              <Loader2 className="h-3 w-3 animate-spin" />
                              <span className="text-gray-400">Loading...</span>
                            </div>
                          ) : stats ? (
                            <span className="font-medium text-green-600">
                              {stats.usageCount} time{stats.usageCount !== 1 ? 's' : ''}
                            </span>
                          ) : (
                            <span className="text-gray-400">-</span>
                          )}
                        </div>

                        {stats && stats.lastUsed && (
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-gray-500">Last used:</span>
                            <div className="flex items-center space-x-1">
                              <Calendar className="h-3 w-3 text-gray-400" />
                              <span className="text-gray-600">{formatLastUsed(stats.lastUsed)}</span>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex items-center justify-between pt-4 border-t border-gray-100">
                      <Link
                        to={`/recipes/${recipe.id}`}
                        className="text-green-600 hover:text-green-700 font-medium text-sm transition-colors"
                      >
                        View Details
                      </Link>
                      
                      <button
                        onClick={() => handleShareRecipe(recipe)}
                        className="flex items-center space-x-2 px-3 py-2 text-green-600 hover:text-green-700 hover:bg-green-50 rounded-lg transition-colors"
                      >
                        <Share2 className="h-4 w-4" />
                        <span className="text-sm font-medium">Share</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
};

export default ExistingRecipesPage;