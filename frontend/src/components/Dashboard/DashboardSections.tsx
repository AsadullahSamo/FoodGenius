import React, { useState, useEffect, useCallback } from 'react';
import { Plus, Calendar, Leaf, ChefHat, Utensils, AlertCircle } from 'lucide-react';
import useDashboardStore from '../../stores/dashboardStore';
import useAuthStore from '../../stores/authStore';
import QuickPlanningModal from './QuickPlanningModal';
import SustainabilityTrend from './SustainabilityTrend';
import RecipeCard from './RecipeCard';
import type { Recipe } from '../../types/dashboard';
import CommunityWidget from './CommunityWidget';

const getSustainabilityColor = (score: number) =>
  score >= 80 ? 'text-green-600' : score >= 50 ? 'text-yellow-600' : 'text-red-600';

const getSustainabilityBgColor = (score: number) =>
  score >= 80 ? 'bg-green-50 border-green-200' : score >= 50 ? 'bg-yellow-50 border-yellow-200' : 'bg-red-50 border-red-200';
const getSustainabilityMessage = (score: number) => {
  return score >= 80 ? 'Excellent choices! 🌱' : score >= 50 ? 'Good progress! 🌿' : 'Room for improvement 🌱';
};


const MEAL_TYPES = ['breakfast', 'lunch', 'dinner'] as const;

const MealSkeletonItem: React.FC = () => (
  <div className="animate-pulse flex items-center space-x-3 p-3">
    <div className="w-12 h-12 bg-gray-200 rounded-lg"></div>
    <div className="flex-1">
      <div className="h-4 bg-gray-200 rounded w-1/3 mb-2"></div>
      <div className="h-3 bg-gray-200 rounded w-2/3"></div>
    </div>
  </div>
);

const SkeletonList: React.FC<{ count: number }> = ({ count }) => (
  <>
    {[...Array(count)].map((_, i) => (
      <MealSkeletonItem key={i} />
    ))}
  </>
);

const MealCard: React.FC<{
  mealType: string;
  recipe?: Recipe;
  onRecipeClick: () => void;
}> = React.memo(({ mealType, recipe, onRecipeClick }) => {
  const mealIcons = {
    breakfast: '🌅',
    lunch: '☀️', 
    dinner: '🌙'
  };

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onRecipeClick();
    }
  };
  
  return (
    <div 
      className="group relative bg-white border border-gray-200 rounded-xl hover:border-green-300 hover:shadow-lg transition-all duration-300 overflow-hidden cursor-pointer focus-within:ring-2 focus-within:ring-green-500 focus-within:ring-offset-2"
      onClick={onRecipeClick}
      onKeyDown={handleKeyDown}
      tabIndex={0}
      role="button"
      aria-label={recipe ? `View ${recipe.title} recipe for ${mealType}` : `Add ${mealType} meal`}
    >
      <div className="absolute inset-0 bg-gradient-to-r from-green-50/0 to-green-50/50 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
      <div className="relative flex items-center space-x-3 p-3">
        <div className="flex-shrink-0">
          {recipe?.imageUrl ? (
            <div className="w-12 h-12 rounded-lg overflow-hidden shadow-sm ring-1 ring-white">
              <img
                src={recipe.imageUrl}
                alt={`${recipe.title} recipe`}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
            </div>
          ) : (
            <div className="w-12 h-12 bg-gradient-to-br from-gray-100 to-gray-200 rounded-lg flex items-center justify-center shadow-sm">
              <div className="text-xl" aria-hidden="true">{mealIcons[mealType as keyof typeof mealIcons]}</div>
            </div>
          )}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center space-x-2 mb-1">
            <h4 className="font-semibold text-gray-900 capitalize text-sm">{mealType}</h4>
            <div className="w-1.5 h-1.5 bg-green-400 rounded-full opacity-60" aria-hidden="true"></div>
          </div>
          {recipe ? (
            <div>
              <h5 className="text-gray-700 font-medium text-sm truncate mb-1">
                {recipe.title}
              </h5>
              <div className="flex items-center space-x-2 text-xs">
                <div className="flex items-center space-x-1 bg-blue-50 px-1.5 py-0.5 rounded-md">
                  <span className="text-blue-600" aria-hidden="true">⏱</span>
                  <span className="text-blue-700 font-medium" aria-label={`Prep time: ${recipe.prepTime ? `${recipe.prepTime} minutes` : 'Quick'}`}>
                    {recipe.prepTime ? `${recipe.prepTime}m` : 'Quick'}
                  </span>
                </div>
                <div className="flex items-center space-x-1 bg-green-50 px-1.5 py-0.5 rounded-md">
                  <Leaf className="h-2.5 w-2.5 text-green-600" aria-hidden="true" />
                  <span className="text-green-700 font-medium" aria-label={`Sustainability score: ${recipe.sustainabilityScore} out of 100`}>
                    {recipe.sustainabilityScore}
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex items-center space-x-2">
              <p className="text-gray-500 text-sm">Not planned yet</p>
              <div className="w-1 h-1 bg-gray-300 rounded-full" aria-hidden="true"></div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
});

const DashboardSections: React.FC = () => {
  const [isQuickPlanModalOpen, setIsQuickPlanModalOpen] = useState(false);
  const { user } = useAuthStore();

  const todaysMealPlan = useDashboardStore(state => state.todaysMealPlan);
  const todaysRecipes = useDashboardStore(state => state.todaysRecipes);
  const loadingTodaysMealPlan = useDashboardStore(state => state.loadingTodaysMealPlan);
  const loadTodaysMealPlan = useDashboardStore(state => state.loadTodaysMealPlan);
  const sustainabilityTrend = useDashboardStore(state => state.sustainabilityTrend);
  const loadingSustainabilityTrend = useDashboardStore(state => state.loadingSustainabilityTrend);
  const loadSustainabilityTrend = useDashboardStore(state => state.loadSustainabilityTrend);
  const error = useDashboardStore(state => state.error);

  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null);

  // Load today's meal plan on mount
  useEffect(() => {
    let hasAttemptedLoad = false;
    
    const loadData = async () => {
      if (!hasAttemptedLoad && !todaysMealPlan && !loadingTodaysMealPlan) {
        hasAttemptedLoad = true;
        try {
          await loadTodaysMealPlan();
        } catch (error) {
          console.error('Failed to load meal plan:', error);
        }
      }
    };
    
    loadData();
  }, []);

  // Load sustainability trend on mount
  useEffect(() => {
    let hasAttemptedLoad = false;

    const loadData = async () => {
      if (sustainabilityTrend.length === 0 && !loadingSustainabilityTrend) {
        hasAttemptedLoad = true;
        try {
          await loadSustainabilityTrend();
        } catch (error) {
          console.error('Failed to load meal plan:', error);
        }
      }
      if (!hasAttemptedLoad && !todaysMealPlan && !loadingTodaysMealPlan) {
        hasAttemptedLoad = true;
        try {
          await loadTodaysMealPlan();
        } catch (error) {
          console.error('Failed to load meal plan:', error);
        }
      }
    };

    loadData();

    
  }, []);

  const getRecipeById = useCallback(
    (recipeId: string | undefined) =>
      recipeId ? todaysRecipes.find(r => r.id === recipeId) : undefined,
    [todaysRecipes]
  );

  const calculateActualSustainabilityScore = useCallback(() => {
    if (!todaysMealPlan || todaysRecipes.length === 0) {
      return todaysMealPlan?.dailySustainabilityScore || 0;
    }

    const mealRecipeIds = [
      todaysMealPlan.breakfastRecipeId,
      todaysMealPlan.lunchRecipeId,
      todaysMealPlan.dinnerRecipeId
    ].filter(Boolean);

    if (mealRecipeIds.length === 0) {
      return 0;
    }

    const mealRecipes = mealRecipeIds
      .map(id => todaysRecipes.find(r => r.id === id))
      .filter(Boolean) as Recipe[];

    if (mealRecipes.length === 0) {
      return todaysMealPlan.dailySustainabilityScore || 0;
    }

    const totalScore = mealRecipes.reduce((sum, recipe) => sum + Number(recipe.sustainabilityScore || 0), 0);
    return Math.round(totalScore / mealRecipes.length);
  }, [todaysMealPlan, todaysRecipes]);

  const actualSustainabilityScore = calculateActualSustainabilityScore();

  const handleRecipeClick = useCallback(
    (recipeId: string) => {
      const recipe = todaysRecipes.find(r => r.id === recipeId);
      if (recipe) {
        setSelectedRecipe(recipe);
        setIsDetailsOpen(true);
      } else {
        console.warn('⚠️ Recipe not found for id:', recipeId);
      }
    },
    [todaysRecipes, todaysMealPlan]
  );


  const handleQuickPlan = useCallback(() => setIsQuickPlanModalOpen(true), []);

  const handleModalClose = useCallback(() => {
    setIsQuickPlanModalOpen(false);
  }, []);

  const closeDetails = useCallback(() => {
    setIsDetailsOpen(false);
    setSelectedRecipe(null);
  }, []);

  const makeRecipeClickHandler = useCallback(
    (id?: string) => () => id && handleRecipeClick(id),
    [handleRecipeClick]
  );

  if (error && !loadingTodaysMealPlan) {
    return (
      <div className="max-w-7xl mx-auto">
        <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center">
          <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <h2 className="text-lg font-semibold text-red-800 mb-2">Unable to load dashboard</h2>
          <p className="text-red-600 mb-4">{error}</p>
          <p className="text-sm text-red-500">Please try refreshing the page.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <section 
        className="bg-gradient-to-br from-white to-gray-50 rounded-xl shadow-lg bg-white/80 backdrop-blur-sm rounded-2xl shadow-2xl shadow-green-500/50 border border-green-100/50 p-6"
        aria-labelledby="todays-meals-heading"
      >
        <header className="flex items-center justify-between mb-5">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-gradient-to-r from-green-500 to-emerald-600 rounded-lg flex items-center justify-center shadow-md">
              <Utensils className="h-5 w-5 text-white" aria-hidden="true" />
            </div>
            <div>
              <h2 id="todays-meals-heading" className="text-xl font-bold text-gray-800">Today's Meals</h2>
              <p className="text-xs text-gray-500">Plan your perfect day</p>
            </div>
          </div>
          <div className="flex items-center space-x-1 text-gray-400">
            <Calendar className="h-4 w-4" aria-hidden="true" />
            <span className="text-xs font-medium" aria-label={`Today's date: ${new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric' })}`}>
              {new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
            </span>
          </div>
        </header>
        {!loadingTodaysMealPlan && (!todaysMealPlan || (!todaysMealPlan.breakfastRecipeId && !todaysMealPlan.lunchRecipeId && !todaysMealPlan.dinnerRecipeId)) && (
          <div className="text-center py-8" role="region" aria-label="Empty meal plan state">
            <div className="relative mb-4">
              <div className="w-16 h-16 bg-gradient-to-br from-gray-100 to-gray-200 rounded-full mx-auto flex items-center justify-center shadow-inner">
                <ChefHat className="h-8 w-8 text-gray-400" aria-hidden="true" />
              </div>
              <div className="absolute -top-1 -right-1 w-5 h-5 bg-gradient-to-r from-yellow-400 to-orange-500 rounded-full flex items-center justify-center shadow-md">
                <Plus className="h-2.5 w-2.5 text-white" aria-hidden="true" />
              </div>
            </div>
            <h3 className="text-lg font-semibold text-gray-700 mb-2">Ready to plan something delicious?</h3>
            <p className="text-gray-500 mb-6 max-w-xs mx-auto text-sm">Start planning your meals for today!</p>
            <button
              onClick={handleQuickPlan}
              className="bg-gradient-to-r from-green-600 to-emerald-700 hover:from-green-700 hover:to-emerald-800 text-white px-6 py-3 rounded-lg font-medium transition-all duration-300 inline-flex items-center space-x-2 shadow-md hover:shadow-lg transform hover:-translate-y-0.5 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2"
              aria-label="Open meal planning interface"
            >
              <Utensils className="h-4 w-4" aria-hidden="true" />
              <span>Plan Today's Meals</span>
            </button>
          </div>
        )}

        {loadingTodaysMealPlan ? (
          <div className="space-y-4">
            <SkeletonList count={3} />
          </div>
        ) : todaysMealPlan && (todaysMealPlan.breakfastRecipeId || todaysMealPlan.lunchRecipeId || todaysMealPlan.dinnerRecipeId) ? (
          <nav className="space-y-4" aria-label="Today's planned meals">
            {MEAL_TYPES.map(mealType => (
              <MealCard
                key={mealType}
                mealType={mealType}
                recipe={getRecipeById(
                  mealType === 'breakfast' ? todaysMealPlan?.breakfastRecipeId || undefined :
                    mealType === 'lunch' ? todaysMealPlan?.lunchRecipeId || undefined :
                      mealType === 'dinner' ? todaysMealPlan?.dinnerRecipeId || undefined : undefined
                )}
                onRecipeClick={makeRecipeClickHandler((todaysMealPlan?.[`${mealType}RecipeId` as keyof typeof todaysMealPlan] as string | null) || undefined)}
              />
            ))}
          </nav>
        ) : null}
        {todaysMealPlan && (todaysMealPlan.breakfastRecipeId || todaysMealPlan.lunchRecipeId || todaysMealPlan.dinnerRecipeId) && (
          <div className="mt-4 pt-4 border-t border-gray-100 space-y-3">
            {((todaysMealPlan.budgetAllocated !== undefined && todaysMealPlan.budgetAllocated !== null) || 
              (todaysMealPlan.estimatedCost !== undefined && todaysMealPlan.estimatedCost !== null)) && (
              <div className="flex items-center justify-between text-sm">
                <div className="flex items-center space-x-4">
                  {(todaysMealPlan.budgetAllocated !== undefined && todaysMealPlan.budgetAllocated !== null) && (
                    <div className="flex items-center space-x-1 text-blue-600">
                      <span className="font-medium">Budget:</span>
                      <span className="text-blue-700">{new Intl.NumberFormat('en-US', { style: 'currency', currency: (user?.currency || 'USD') }).format(Number(todaysMealPlan.budgetAllocated))}</span>
                    </div>
                  )}
                  {(todaysMealPlan.estimatedCost !== undefined && todaysMealPlan.estimatedCost !== null) && (
                    <div className="flex items-center space-x-1 text-green-600">
                      <span className="font-medium">Spent:</span>
                      <span className="text-green-700">{new Intl.NumberFormat('en-US', { style: 'currency', currency: (user?.currency || 'USD') }).format(Number(todaysMealPlan.estimatedCost))}</span>
                    </div>
                  )}
                </div>
                {(todaysMealPlan.budgetAllocated !== undefined && todaysMealPlan.budgetAllocated !== null) && 
                 (todaysMealPlan.estimatedCost !== undefined && todaysMealPlan.estimatedCost !== null) && (
                  <div className={`text-xs font-medium ${
                    Number(todaysMealPlan.estimatedCost) > Number(todaysMealPlan.budgetAllocated)
                      ? 'text-red-600'
                      : 'text-green-600'
                  }`}>
                    {Number(todaysMealPlan.estimatedCost) > Number(todaysMealPlan.budgetAllocated) ? '⚠️ Over budget' : '✅ Within budget'}
                  </div>
                )}
              </div>
            )}
            
            <button
              onClick={handleQuickPlan}
              className="w-full bg-gradient-to-r from-green-50 to-emerald-50 hover:from-green-100 hover:to-emerald-100 text-green-700 hover:text-green-800 border border-green-200 hover:border-green-300 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-300 flex items-center justify-center space-x-2 shadow-sm hover:shadow-md focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2"
              aria-label="Modify today's meal plan"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Modify Plan</span>
            </button>
          </div>
        )}
      </section>

      <section 
        className="bg-gradient-to-br from-white to-gray-50 rounded-xl shadow-lg bg-white/80 backdrop-blur-sm rounded-2xl shadow-2xl shadow-green-500/50 border border-green-100/50 p-6"
        aria-labelledby="sustainability-score-heading"
      >
        <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-bl from-green-200/15 to-transparent rounded-full -mr-12 -mt-12" aria-hidden="true"></div>
        <div className="absolute bottom-0 left-0 w-16 h-16 bg-gradient-to-tr from-emerald-200/15 to-transparent rounded-full -ml-8 -mb-8" aria-hidden="true"></div>
        
        <header className="relative flex items-center justify-between mb-5">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-gradient-to-r from-green-600 to-emerald-700 rounded-lg flex items-center justify-center shadow-md">
              <Leaf className="h-5 w-5 text-white" aria-hidden="true" />
            </div>
            <div>
              <h2 id="sustainability-score-heading" className="text-xl font-bold text-green-800">Sustainability Score</h2>
              <p className="text-xs text-green-600">Your environmental impact</p>
            </div>
          </div>
          <div className="flex items-center space-x-1" aria-hidden="true">
            <div className="w-1.5 h-1.5 bg-green-400 rounded-full animate-pulse"></div>
            <div className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse" style={{animationDelay: '0.5s'}}></div>
            <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse" style={{animationDelay: '1s'}}></div>
          </div>
        </header>

        {loadingTodaysMealPlan ? (
          <div className="animate-pulse">
            <div className="h-16 bg-gray-200 rounded-lg mb-4"></div>
            <div className="h-4 bg-gray-200 rounded w-2/3"></div>
          </div>
        ) : todaysMealPlan ? (
          <div className="relative text-center" role="region" aria-label="Sustainability score display">
            <div className="relative inline-block mb-4">
              <div 
                className={`w-20 h-20 rounded-full border-4 ${getSustainabilityBgColor(actualSustainabilityScore)} shadow-lg relative overflow-hidden`}
                role="img"
                aria-label={`Sustainability score: ${actualSustainabilityScore} out of 100`}
              >
                <div className="absolute inset-0 bg-gradient-to-br from-white/20 to-transparent" aria-hidden="true"></div>
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className={`text-2xl font-bold ${getSustainabilityColor(actualSustainabilityScore)}`}>
                    {actualSustainabilityScore}
                  </span>
                </div>
              </div>
              <div className="absolute -bottom-1 left-1/2 transform -translate-x-1/2">
                <div className={`px-2 py-0.5 rounded-full text-xs font-medium shadow-sm ${getSustainabilityBgColor(actualSustainabilityScore)} ${getSustainabilityColor(actualSustainabilityScore)}`}>
                  /100
                </div>
              </div>
            </div>
            
            <div className="space-y-3">
              <div className={`px-3 py-2 rounded-lg ${getSustainabilityBgColor(actualSustainabilityScore)} border ${getSustainabilityColor(actualSustainabilityScore).replace('text-', 'border-')}`}>
                <div className="flex items-center justify-center space-x-2">
                  <span className="text-lg" aria-hidden="true">
                    {actualSustainabilityScore >= 80 ? '🌱' : actualSustainabilityScore >= 50 ? '🌿' : '🌾'}
                  </span>
                  <span className={`font-medium text-sm ${getSustainabilityColor(actualSustainabilityScore)}`}>
                    {getSustainabilityMessage(actualSustainabilityScore)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="relative text-center py-8" role="region" aria-label="No sustainability data available">
            <div className="relative inline-block mb-4">
              <div 
                className="w-20 h-20 rounded-full border-4 border-dashed border-gray-300 bg-gray-50 shadow-inner relative overflow-hidden"
                role="img"
                aria-label="No sustainability score available"
              >
                <div className="absolute inset-0 bg-gradient-to-br from-gray-100/50 to-transparent" aria-hidden="true"></div>
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-2xl text-gray-400 font-light">--</span>
                </div>
              </div>
              <div className="absolute -bottom-1 left-1/2 transform -translate-x-1/2">
                <div className="px-2 py-0.5 bg-gray-200 text-gray-500 rounded-full text-xs font-medium shadow-sm">
                  /100
                </div>
              </div>
            </div>
            
            <div className="space-y-3">
              <h3 className="text-base font-semibold text-gray-600">No Impact Data Yet</h3>
              <div className="flex items-center justify-center space-x-2 text-sm text-gray-500">
                <span aria-hidden="true">🌱</span>
                <span>Plan meals to track your impact</span>
              </div>
              
              <div className="px-3 py-2 bg-gray-100 border border-dashed border-gray-300 rounded-lg">
                <div className="flex items-center justify-center space-x-2">
                  <span className="text-lg" aria-hidden="true">✨</span>
                  <span className="text-gray-600 font-medium text-sm">Start your sustainability journey!</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </section>
  <CommunityWidget />
      </div>
      
      <div className="mt-6">
        <SustainabilityTrend 
          data={sustainabilityTrend}
          loading={loadingSustainabilityTrend}
          userSustainabilityGoal={user?.sustainability_goal || 80}
        />
      </div>
      
      <QuickPlanningModal
        key={todaysMealPlan?.id || 'no-plan'}
        isOpen={isQuickPlanModalOpen}
        onClose={handleModalClose}
      />

      {isDetailsOpen && selectedRecipe && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto px-4 py-8">
          <div className="fixed inset-0 transition-opacity bg-gray-500 bg-opacity-50" onClick={closeDetails} />
          <div className="relative max-w-2xl w-full">
            <div className="absolute top-2 right-2 z-10">
              <button 
                onClick={closeDetails} 
                className="w-8 h-8 bg-white rounded-full shadow-lg flex items-center justify-center text-gray-600 hover:text-gray-800"
              >
                ✕
              </button>
            </div>
            <RecipeCard 
              recipe={selectedRecipe}
              className="shadow-2xl"
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default DashboardSections;