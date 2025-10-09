import React, { useState, useEffect } from 'react';
import { Clock, Users, Leaf, ChefHat, ArrowLeft, Star, MessageSquare, Loader2, Send, Share2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Recipe } from '../../types/dashboard';
import useAuthStore from '../../stores/authStore';
import { useToast } from '../../hooks/useToast';
import api from '../../services/api';
import { getTrending, getLeaderboard } from '../../services/communityApiService';

interface UserProfile {
  id: string;
  name: string;
  email?: string;
  recipesCount: number;
  // Indicates where this user entry was sourced from
  // 'users' => /auth/users endpoint (authored recipes path)
  // 'activity' => derived from community activity (shared recipes path)
  source?: 'users' | 'activity';
}

interface RecipeReview {
  id: string;
  userId: string;
  rating: number;
  comment?: string;
  createdAt: string;
  helpfulnessVotes?: number;
  isModerated?: boolean;
}

interface RecipeWithReviews extends Recipe {
  description: string | undefined;
  reviewCount?: number;
  averageRating?: number;
  reviews?: RecipeReview[];
}

const ExistingRecipesPage: React.FC = () => {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [selectedUser, setSelectedUser] = useState<UserProfile | null>(null);
  const [recipes, setRecipes] = useState<RecipeWithReviews[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingRecipes, setLoadingRecipes] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [recipesPage, setRecipesPage] = useState(0);
  const [hasMoreRecipes, setHasMoreRecipes] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [showReviewModal, setShowReviewModal] = useState<string | null>(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const { user } = useAuthStore();
  const { show: showToast } = useToast();

  // Shared recipes across the community
  const [sharedRecipes, setSharedRecipes] = useState<RecipeWithReviews[]>([]);
  const [loadingShared, setLoadingShared] = useState(true);
  const [sharedError, setSharedError] = useState<string | null>(null);
  const [sharerStats, setSharerStats] = useState<Record<string, { count: number; lastSharedAt?: string }>>({});
  const [viewMode, setViewMode] = useState<'shared' | 'members'>('shared');
  // Map of userId -> unique shared recipe IDs (from community activity)
  const [sharedByUserMap, setSharedByUserMap] = useState<Record<string, string[]>>({});
  // Map of userId -> display name fetched from /auth/users
  const [userNameById, setUserNameById] = useState<Record<string, string>>({});

  const formatRelativeTime = (dateStr?: string) => {
    if (!dateStr) return '';
    const diff = Date.now() - new Date(dateStr).getTime();
    if (isNaN(diff)) return '';
    const sec = Math.floor(diff / 1000);
    if (sec < 60) return `${sec}s ago`;
    const min = Math.floor(sec / 60);
    if (min < 60) return `${min}m ago`;
    const hr = Math.floor(min / 60);
    if (hr < 24) return `${hr}h ago`;
    const day = Math.floor(hr / 24);
    if (day < 30) return `${day}d ago`;
    const mo = Math.floor(day / 30);
    if (mo < 12) return `${mo}mo ago`;
    const yr = Math.floor(mo / 12);
    return `${yr}y ago`;
  };

  const RECIPES_PER_PAGE = 12;

  const loadUsers = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Get all users from the new backend endpoint
      const usersResponse = await api.get('/auth/users', {
        params: { limit: 200 }
      });
      
      if (!usersResponse.data.success) {
        throw new Error(usersResponse.data.message || 'Failed to fetch users');
      }
      
      const allUsers = usersResponse.data.data || [];

      // cache names by id for later use (including activity-derived members)
      const nameMap: Record<string, string> = {};
      allUsers.forEach((u: any) => {
        const id = String(u.id);
        const name = (u.name && String(u.name).trim()) || `User ${id.slice(0, 8)}`;
        nameMap[id] = name;
      });
      setUserNameById(nameMap);
      
      const usersWithCounts = await Promise.all(
        allUsers.map(async (userProfile: any) => {
          try {
            const recipesResponse = await api.get('/recipes', {
              params: { userId: userProfile.id, limit: 1000 }
            });
            
            const recipeCount = recipesResponse.data.success ? recipesResponse.data.data.length : 0;
            
            return {
              id: userProfile.id,
              name: userProfile.name || `User ${userProfile.id.slice(0, 8)}`,
              recipesCount: recipeCount,
              source: 'users' as const
            };
          } catch {
            return {
              id: userProfile.id,
              name: userProfile.name || `User ${userProfile.id.slice(0, 8)}`,
              recipesCount: 0,
              source: 'users' as const
            };
          }
        })
      );
      
      // Filter users with recipes and sort by recipe count
      const activeUsers = usersWithCounts
        .filter(u => u.recipesCount > 0)
        .sort((a, b) => b.recipesCount - a.recipesCount);
        
      setUsers(activeUsers);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load users');
      console.error('Error loading users:', err);
    } finally {
      setLoading(false);
    }
  };
  
  const loadUserRecipes = async (userId: string, page = 0, append = false) => {
    try {
      if (!append) {
        setLoadingRecipes(true);
        setRecipes([]);
        setRecipesPage(0);
      } else {
        setLoadingMore(true);
      }
      
      setError(null);
      const recipesResponse = await api.get('/recipes', {
        params: {
          userId: userId,
          limit: RECIPES_PER_PAGE,
          offset: page * RECIPES_PER_PAGE
        }
      });
      
      if (!recipesResponse.data.success) {
        throw new Error(recipesResponse.data.message || 'Failed to load recipes');
      }
      
      const paginatedRecipes = recipesResponse.data.data || [];
      
      // Load reviews for each recipe
      const recipesWithReviews = await Promise.all(
        paginatedRecipes.map(async (recipe: Recipe) => {
          try {
            const reviewsResponse = await api.get(`/recipes/${recipe.id}/reviews`);
            const reviews = reviewsResponse.data.success ? reviewsResponse.data.data : [];
            const reviewCount = reviews.length;
            const averageRating = reviews.length > 0 
              ? reviews.reduce((sum: number, r: any) => sum + r.rating, 0) / reviews.length 
              : 0;
            
            return {
              ...recipe,
              reviewCount,
              averageRating,
              reviews: reviews.slice(0, 3)
            };
          } catch {
            return {
              ...recipe,
              reviewCount: 0,
              averageRating: 0,
              reviews: []
            };
          }
        })
      );
      
      if (append) {
        setRecipes(prev => [...prev, ...recipesWithReviews]);
      } else {
        setRecipes(recipesWithReviews);
      }
      
      setHasMoreRecipes(paginatedRecipes.length === RECIPES_PER_PAGE);
      setRecipesPage(page);
      
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load user recipes');
      console.error('Error loading user recipes:', err);
    } finally {
      setLoadingRecipes(false);
      setLoadingMore(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  useEffect(() => {
    // Load shared recipes based on community 'recipe_shared' activities
    (async () => {
      try {
        setLoadingShared(true);
        setSharedError(null);
        const activities = await getTrending({ limit: 100 });
        // In parallel, try to resolve display names from leaderboard
        try {
          const leaderboard = await getLeaderboard({ limit: 500 });
          if (Array.isArray(leaderboard)) {
            setUserNameById((prev) => {
              const copy = { ...prev };
              leaderboard.forEach((entry) => {
                const uid = String(entry.userId);
                const dn = entry.displayName && String(entry.displayName).trim();
                if (dn) copy[uid] = dn;
              });
              return copy;
            });
          }
        } catch (e) {
          // non-fatal
          console.warn('Failed to load leaderboard for names', e);
        }
        const ids = Array.from(new Set(
          (activities || [])
            .filter(a => a.activityType === 'recipe_shared' && a.resourceType === 'recipe' && a.resourceId)
            .map(a => String(a.resourceId))
        ));

        // Build sharer stats (count and last shared timestamp)
        const stats: Record<string, { count: number; lastSharedAt?: string }> = {};
        const userToRecipeIds: Record<string, string[]> = {};
        (activities || [])
          .filter(a => a.activityType === 'recipe_shared' && a.resourceId && a.userId)
          .forEach(a => {
            const uid = String(a.userId);
            const t = a.createdAt ? new Date(a.createdAt).toISOString() : undefined;
            if (!stats[uid]) stats[uid] = { count: 0, lastSharedAt: t };
            stats[uid].count += 1;
            if (t && (!stats[uid].lastSharedAt || new Date(t).getTime() > new Date(stats[uid].lastSharedAt!).getTime())) {
              stats[uid].lastSharedAt = t;
            }
            if (!userToRecipeIds[uid]) userToRecipeIds[uid] = [];
            const rid = String(a.resourceId);
            if (!userToRecipeIds[uid].includes(rid)) userToRecipeIds[uid].push(rid);
          });
        setSharerStats(stats);
        setSharedByUserMap(userToRecipeIds);

        if (ids.length === 0) {
          setSharedRecipes([]);
          return;
        }

        const recipes = await Promise.all(ids.map(async (id) => {
          try {
            const res = await api.get(`/recipes/${id}`);
            const recipe: Recipe = res.data.data;
            // Load a few reviews for preview
            try {
              const reviewsRes = await api.get(`/recipes/${id}/reviews`);
              const reviews = reviewsRes.data.success ? reviewsRes.data.data : [];
              const reviewCount = reviews.length;
              const averageRating = reviews.length > 0 
                ? reviews.reduce((sum: number, r: any) => sum + r.rating, 0) / reviews.length 
                : 0;
              return { ...recipe, reviewCount, averageRating, reviews: reviews.slice(0, 3) } as RecipeWithReviews;
            } catch {
              return { ...recipe, reviewCount: 0, averageRating: 0, reviews: [] } as RecipeWithReviews;
            }
          } catch {
            return null;
          }
        }));

        setSharedRecipes(recipes.filter(Boolean) as RecipeWithReviews[]);
      } catch (err) {
        setSharedError('Failed to load shared recipes');
        console.error('Error loading shared recipes:', err);
      } finally {
        setLoadingShared(false);
      }
    })();
  }, []);

  // If we selected an activity-derived user and later we resolve their real name, update the header/card name
  useEffect(() => {
    if (selectedUser && selectedUser.source === 'activity') {
      const resolved = userNameById[selectedUser.id];
      if (resolved && resolved !== selectedUser.name) {
        setSelectedUser({ ...selectedUser, name: resolved });
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userNameById]);
  
  // Load recipes by a fixed list of IDs (used for activity-derived members)
  const loadSharedRecipesByUser = async (userId: string, page = 0, append = false) => {
    try {
      const idsForUser = sharedByUserMap[userId];
      let allIds = idsForUser;
      // Fallback: if not present yet, fetch trending directly and compute for the user
      if (!allIds) {
        const activities = await getTrending({ limit: 200 });
        allIds = Array.from(new Set(
          (activities || [])
            .filter(a => a.activityType === 'recipe_shared' && String(a.userId) === String(userId) && a.resourceType === 'recipe' && a.resourceId)
            .map(a => String(a.resourceId))
        ));
      }
      if (!allIds || allIds.length === 0) {
        if (!append) {
          setRecipes([]);
          setHasMoreRecipes(false);
          setRecipesPage(0);
        }
        return;
      }
      if (!append) {
        setLoadingRecipes(true);
        setRecipes([]);
        setRecipesPage(0);
      } else {
        setLoadingMore(true);
      }

      const start = page * RECIPES_PER_PAGE;
      const end = start + RECIPES_PER_PAGE;
      const pageIds = allIds.slice(start, end);

      const pageRecipes = await Promise.all(pageIds.map(async (id) => {
        try {
          const res = await api.get(`/recipes/${id}`);
          const recipe: Recipe = res.data.data;
          try {
            const reviewsResponse = await api.get(`/recipes/${id}/reviews`);
            const reviews = reviewsResponse.data.success ? reviewsResponse.data.data : [];
            const reviewCount = reviews.length;
            const averageRating = reviews.length > 0 
              ? reviews.reduce((sum: number, r: any) => sum + r.rating, 0) / reviews.length 
              : 0;
            return { ...recipe, reviewCount, averageRating, reviews: reviews.slice(0, 3) } as RecipeWithReviews;
          } catch {
            return { ...recipe, reviewCount: 0, averageRating: 0, reviews: [] } as RecipeWithReviews;
          }
        } catch {
          return null;
        }
      }));

      const cleaned = pageRecipes.filter(Boolean) as RecipeWithReviews[];
      if (append) {
        setRecipes(prev => [...prev, ...cleaned]);
      } else {
        setRecipes(cleaned);
      }
      setHasMoreRecipes(end < allIds.length);
      setRecipesPage(page);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load shared recipes for user');
      console.error('Error loading shared recipes for user:', err);
    } finally {
      setLoadingRecipes(false);
      setLoadingMore(false);
    }
  };
  
  const handleUserSelect = (userProfile: UserProfile) => {
    setSelectedUser(userProfile);
    if (userProfile.source === 'activity') {
      loadSharedRecipesByUser(userProfile.id);
    } else {
      loadUserRecipes(userProfile.id);
    }
  };
  
  const handleLoadMore = () => {
    if (selectedUser && hasMoreRecipes && !loadingMore) {
      if (selectedUser.source === 'activity') {
        loadSharedRecipesByUser(selectedUser.id, recipesPage + 1, true);
      } else {
        loadUserRecipes(selectedUser.id, recipesPage + 1, true);
      }
    }
  };
  
  const handleBackToUsers = () => {
    setSelectedUser(null);
    setRecipes([]);
    setRecipesPage(0);
    setHasMoreRecipes(false);
  };

  const handleSubmitReview = async (recipeId: string) => {
    if (!user) return;

    try {
      setSubmittingReview(true);
      
      const response = await api.post(`/recipes/${recipeId}/reviews`, {
        rating: reviewRating,
        comment: reviewComment.trim()
      });

      if (response.data.success) {
        showToast('Review submitted successfully!', 'success');
        setShowReviewModal(null);
        setReviewRating(5);
        setReviewComment('');
        
        // Reload recipes to show the new review
        if (selectedUser) {
          loadUserRecipes(selectedUser.id);
        }
      } else {
        throw new Error(response.data.message || 'Failed to submit review');
      }
    } catch (error: any) {
      console.error('Error submitting review:', error);
      showToast(error.response?.data?.message || 'Failed to submit review', 'error');
    } finally {
      setSubmittingReview(false);
    }
  };


  
  const renderStars = (rating: number, interactive = false, onStarClick?: (star: number) => void) => {
    return Array.from({ length: 5 }, (_, i) => (
      <Star
        key={i}
        className={`h-4 w-4 ${interactive ? 'cursor-pointer' : ''} ${
          i < Math.floor(rating) ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'
        } ${interactive && i < rating ? 'hover:fill-yellow-500 hover:text-yellow-500' : ''}`}
        onClick={interactive && onStarClick ? () => onStarClick(i + 1) : undefined}
      />
    ));
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <header className="bg-white shadow-sm border-b border-gray-200">
          <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 py-4">
              <div className="flex items-center space-x-3">
                <Users className="h-8 w-8 text-green-600" />
                <div>
                  <h1 className="text-2xl font-bold text-gray-900">Community Recipes</h1>
                  <p className="text-sm text-gray-600">Discover and rate recipes from our community</p>
                </div>
              </div>
            </div>
          </div>
        </header>

        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-green-600" />
            <span className="ml-3 text-gray-600">Loading community...</span>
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
                {selectedUser && (
                  <button
                    onClick={handleBackToUsers}
                    className="flex items-center space-x-2 px-3 py-2 text-green-600 hover:text-green-700 hover:bg-green-50 rounded-lg transition-colors mr-2"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    <span>Back</span>
                  </button>
                )}
                <Users className="h-8 w-8 text-green-600" />
                <div>
                  <h1 className="text-2xl font-bold text-gray-900">
                    {selectedUser 
                      ? selectedUser.source === 'activity' 
                        ? `Shared by ${selectedUser.name}` 
                        : `${selectedUser.name}'s Recipes`
                      : 'Community Recipes'}
                  </h1>
                  <p className="text-sm text-gray-600">
                    {selectedUser 
                      ? selectedUser.source === 'activity'
                        ? `Browse recipes ${selectedUser.name} shared with the community`
                        : `Browse and rate ${selectedUser.name}'s recipes`
                      : 'Discover recipes shared by our community and explore by member'}
                  </p>
                </div>
              </div>
              
              <div className="flex items-center space-x-3">
                {!selectedUser && (
                  <div className="flex items-center gap-1 rounded-lg border border-gray-200 bg-white p-1">
                    <button
                      onClick={() => setViewMode('shared')}
                      className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${viewMode === 'shared' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'text-gray-700 hover:bg-gray-50'}`}
                      aria-pressed={viewMode === 'shared'}
                    >
                      <Share2 className="h-3.5 w-3.5" />
                      Shared by Community
                      {sharedRecipes.length > 0 && (
                        <span className="ml-1 inline-flex items-center justify-center min-w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 px-1">{sharedRecipes.length}</span>
                      )}
                    </button>
                    <button
                      onClick={() => setViewMode('members')}
                      className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${viewMode === 'members' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'text-gray-700 hover:bg-gray-50'}`}
                      aria-pressed={viewMode === 'members'}
                    >
                      <Users className="h-3.5 w-3.5" />
                      Explore by Member
                      {(() => {
                        const userIds = new Set(users.map(u => u.id));
                        const activityOnlyCount = Object.keys(sharerStats).filter(id => !userIds.has(id)).length;
                        const count = users.length + activityOnlyCount;
                        return count > 0 ? (
                          <span className="ml-1 inline-flex items-center justify-center min-w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 px-1">{count}</span>
                        ) : null;
                      })()}
                    </button>
                  </div>
                )}
                <Link
                  to="/community"
                  className="flex items-center space-x-2 px-3 py-2 text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors text-sm sm:text-base"
                >
                  <span>Back to Community</span>
                </Link>
              </div>
            </div>
          </div>
        </header>

  <main className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-6">
        {error ? (
          <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center">
            <div className="text-red-600 mb-4">
              <Users className="h-12 w-12 mx-auto mb-2" />
              <h2 className="text-lg font-semibold">Error loading data</h2>
              <p>{error}</p>
            </div>
            <button
              onClick={selectedUser 
                ? () => (selectedUser.source === 'activity' 
                  ? loadSharedRecipesByUser(selectedUser.id) 
                  : loadUserRecipes(selectedUser.id)) 
                : loadUsers}
              className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
            >
              Try Again
            </button>
          </div>
        ) : !selectedUser ? (
          // Community Shared Recipes + Users List View (toggle by chips)
          <div className="space-y-10">
            {/* Shared by Community */}
            {viewMode === 'shared' && (
            <section>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold text-gray-900">Shared by Community</h2>
              </div>
              {loadingShared ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="h-6 w-6 animate-spin text-green-600" />
                  <span className="ml-2 text-gray-600">Loading shared recipes…</span>
                </div>
              ) : sharedError ? (
                <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-center text-red-700">{sharedError}</div>
              ) : sharedRecipes.length === 0 ? (
                <div className="text-center py-12">
                  <ChefHat className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                  <p className="text-gray-600">No shared recipes yet. Be the first to share!</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 sm:gap-6">
                  {sharedRecipes.map((recipe) => (
                    <div
                      key={recipe.id}
                      className="bg-white rounded-xl shadow-md hover:shadow-lg transition-all duration-300 overflow-hidden group border border-gray-200 hover:border-green-300 h-full flex flex-col"
                    >
                      {/* Image */}
                      <div className="relative h-44 bg-gray-100 overflow-hidden">
                        {recipe.imageUrl ? (
                          <img
                            src={recipe.imageUrl}
                            alt={recipe.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-green-100 to-emerald-100">
                            <ChefHat className="h-10 w-10 text-green-400" />
                          </div>
                        )}
                      </div>

                      {/* Content */}
                      <div className="p-4 flex flex-col flex-1">
                        <h3 className="text-base font-semibold text-gray-900 mb-2 line-clamp-2">{recipe.title}</h3>
                        <div className="flex items-center space-x-4 text-xs text-gray-600 mb-2">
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
                        {typeof recipe.averageRating !== 'undefined' && (
                          <div className="flex items-center justify-between text-xs mb-1">
                            <span className="text-gray-500">Rating</span>
                            <div className="flex items-center gap-1">
                              <div className="flex items-center">
                                {renderStars(recipe.averageRating || 0)}
                              </div>
                              <span className="font-medium text-gray-700">
                                {recipe.averageRating ? recipe.averageRating.toFixed(1) : '0.0'}
                              </span>
                            </div>
                          </div>
                        )}
                        {typeof recipe.reviewCount !== 'undefined' && (
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-gray-500">Reviews</span>
                            <div className="flex items-center gap-1 text-gray-600">
                              <MessageSquare className="h-3 w-3 text-gray-400" />
                              <span>{recipe.reviewCount}</span>
                            </div>
                          </div>
                        )}
                        <div className="flex items-center justify-between pt-3 mt-auto border-t border-gray-100">
                          <Link to={`/recipes/${recipe.id}`} className="text-green-600 hover:text-green-700 font-medium text-sm">View Details</Link>
                          <button
                            onClick={() => setShowReviewModal(recipe.id)}
                            className="flex items-center space-x-1 px-3 py-1 text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition-colors text-sm"
                          >
                            <Star className="h-4 w-4" />
                            <span>Rate</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
            )}

            {/* Explore by Member */}
            {viewMode === 'members' && (
            <section>
              <h2 className="text-xl font-semibold text-gray-900 mb-4">Explore by Member</h2>
              {(() => {
                // Merge users from /auth/users with activity-derived sharers not already present
                const userIds = new Set(users.map(u => u.id));
                const activityMembers: UserProfile[] = Object.entries(sharerStats)
                  .map(([id, s]) => ({ id, name: userNameById[id] || `User ${id.slice(0, 8)}`, recipesCount: s.count, source: 'activity' as const }))
                  .filter(m => !userIds.has(m.id));
                const memberList: UserProfile[] = [...users, ...activityMembers];
                return memberList.length === 0 ? (
              <div className="text-center py-12">
                <Users className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                <h2 className="text-xl font-semibold text-gray-700 mb-2">No active users found</h2>
                <p className="text-gray-500 mb-6 max-w-md mx-auto">
                  No community members with recipes found. Check back later!
                </p>
              </div>
              ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 sm:gap-6">
                {memberList.map((userProfile) => (
                  <div
                    key={userProfile.id}
                    onClick={() => handleUserSelect(userProfile)}
                    className="bg-white rounded-xl shadow-md hover:shadow-lg transition-all duration-300 overflow-hidden cursor-pointer group border border-gray-200 hover:border-green-300"
                  >
                    <div className="p-6">
                      <div className="flex items-center space-x-4 mb-4">
                        <div className="w-12 h-12 bg-gradient-to-br from-green-400 to-emerald-500 rounded-full flex items-center justify-center text-white font-bold text-lg">
                          {userProfile.name.charAt(0).toUpperCase()}
                        </div>
                        <div className="flex-1">
                          <h3 className="text-lg font-semibold text-gray-900 group-hover:text-green-700 transition-colors">
                            {userProfile.name}
                          </h3>
                          <p className="text-sm text-gray-500">
                            {userProfile.id === user?.id ? 'You' : 'Community Member'}
                          </p>
                          {sharerStats[userProfile.id] && (
                            <p className="mt-1 text-xs text-gray-500">
                              Shared {sharerStats[userProfile.id].count} {sharerStats[userProfile.id].count === 1 ? 'recipe' : 'recipes'} • Last shared {formatRelativeTime(sharerStats[userProfile.id].lastSharedAt)}
                            </p>
                          )}
                        </div>
                      </div>
                      
                       <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-2 text-sm text-gray-600">
                          <ChefHat className="h-4 w-4" />
                          <span>
                            {userProfile.source === 'activity'
                              ? (userProfile.recipesCount === 1 ? `${userProfile.recipesCount} share` : `${userProfile.recipesCount} shares`)
                              : (userProfile.recipesCount === 1 ? `${userProfile.recipesCount} recipe` : `${userProfile.recipesCount} recipes`)
                            }
                          </span>
                        </div>
                         <button
                           onClick={(e) => { e.stopPropagation(); handleUserSelect(userProfile); }}
                           className="inline-flex items-center px-3 py-1.5 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700 transition-colors"
                           aria-label={`View ${userProfile.name}'s recipes`}
                         >
                           View Recipes
                         </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              ); })()}
            </section>
            )}
          </div>
        ) : (
          // Selected User's Recipes View
          <div>
            {loadingRecipes ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-green-600" />
                <span className="ml-3 text-gray-600">Loading recipes...</span>
              </div>
            ) : recipes.length === 0 ? (
              <div className="text-center py-12">
                <ChefHat className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                <h2 className="text-xl font-semibold text-gray-700 mb-2">No recipes found</h2>
                <p className="text-gray-500 mb-6 max-w-md mx-auto">
                  {selectedUser.source === 'activity' 
                    ? `${selectedUser.name} hasn't shared any recipes yet.` 
                    : `${selectedUser.name} hasn't added any recipes yet.`}
                </p>
              </div>
            ) : (
              <div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
                  {recipes.map((recipe) => (
                    <div
                      key={recipe.id}
                      className="bg-white rounded-xl shadow-md hover:shadow-lg transition-all duration-300 overflow-hidden group h-full flex flex-col"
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
                        
                      </div>

                      {/* Recipe Content */}
                      <div className="p-5 flex flex-col flex-1">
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

                          {/* Rating and Reviews */}
                          {recipe.reviewCount !== undefined && (
                            <div className="space-y-2">
                              <div className="flex items-center justify-between text-sm">
                                <span className="text-gray-500">Community Rating:</span>
                                <div className="flex items-center space-x-2">
                                  <div className="flex items-center space-x-1">
                                    {renderStars(recipe.averageRating || 0)}
                                  </div>
                                  <span className="font-medium text-gray-700">
                                    {recipe.averageRating ? recipe.averageRating.toFixed(1) : '0.0'}
                                  </span>
                                </div>
                              </div>

                              <div className="flex items-center justify-between text-sm">
                                <span className="text-gray-500">Reviews:</span>
                                <div className="flex items-center space-x-1">
                                  <MessageSquare className="h-3 w-3 text-gray-400" />
                                  <span className="text-gray-600">
                                    {recipe.reviewCount} review{recipe.reviewCount !== 1 ? 's' : ''}
                                  </span>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Action Buttons */}
                        <div className="flex items-center justify-between pt-4 mt-auto border-t border-gray-100">
                          <Link
                            to={`/recipes/${recipe.id}`}
                            className="text-green-600 hover:text-green-700 font-medium text-sm transition-colors"
                          >
                            View Details
                          </Link>
                          
                          <div className="flex items-center space-x-2">
                            <button
                              onClick={() => setShowReviewModal(recipe.id)}
                              className="flex items-center space-x-1 px-3 py-1 text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition-colors text-sm"
                            >
                              <Star className="h-4 w-4" />
                              <span>Rate</span>
                            </button>
                            
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                
                {/* Load More Button */}
                {hasMoreRecipes && (
                  <div className="text-center mt-8">
                    <button
                      onClick={handleLoadMore}
                      disabled={loadingMore}
                      className="flex items-center space-x-2 px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed mx-auto"
                    >
                      {loadingMore ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <ChefHat className="h-4 w-4" />
                      )}
                      <span>{loadingMore ? 'Loading...' : `Load More Recipes`}</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Review Modal */}
      {showReviewModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
            <h3 className="text-lg font-semibold mb-4">Rate this Recipe</h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Rating</label>
                <div className="flex items-center space-x-1">
                  {renderStars(reviewRating, true, (star) => setReviewRating(star))}
                  <span className="ml-2 text-sm text-gray-600">({reviewRating}/5)</span>
                </div>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Comment (optional)</label>
                <textarea
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="Share your thoughts about this recipe..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  rows={3}
                  maxLength={500}
                />
                <div className="text-xs text-gray-500 mt-1">{reviewComment.length}/500</div>
              </div>
            </div>
            
            <div className="flex justify-end space-x-3 mt-6">
              <button
                onClick={() => {
                  setShowReviewModal(null);
                  setReviewRating(5);
                  setReviewComment('');
                }}
                className="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors"
                disabled={submittingReview}
              >
                Cancel
              </button>
              <button
                onClick={() => handleSubmitReview(showReviewModal)}
                disabled={submittingReview}
                className="flex items-center space-x-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {submittingReview ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                <span>{submittingReview ? 'Submitting...' : 'Submit Review'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ExistingRecipesPage;
