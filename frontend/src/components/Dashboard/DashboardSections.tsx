import React, { useCallback, useState } from 'react';
import { Plus, Calendar, Leaf, TrendingUp, ChefHat, Utensils } from 'lucide-react';
import useDashboardStore from '../../stores/dashboardStore';
import QuickPlanningModal from './QuickPlanningModal';
import type { Recipe } from '../../types/dashboard';

const getSustainabilityColor = (score: number) =>
  score >= 80 ? 'text-green-600' : score >= 50 ? 'text-yellow-600' : 'text-red-600';

const getSustainabilityBgColor = (score: number) =>
  score >= 80 ? 'bg-green-50 border-green-200' : score >= 50 ? 'bg-yellow-50 border-yellow-200' : 'bg-red-50 border-red-200';
const getSustainabilityMessage = (score: number) => {
  return score >= 80 ? 'Excellent choices! 🌱' : score >= 50 ? 'Good progress! 🌿' : 'Room for improvement 🌱';
};

const formatDate = (dateString: string) =>
  new Date(dateString).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });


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

const ActivitySkeletonItem: React.FC = () => (
  <div className="animate-pulse flex items-center space-x-3">
    <div className="w-10 h-10 bg-gray-200 rounded-lg"></div>
    <div className="flex-1">
      <div className="h-4 bg-gray-200 rounded w-3/4 mb-1"></div>
      <div className="h-3 bg-gray-200 rounded w-1/2"></div>
    </div>
  </div>
);

const SkeletonList: React.FC<{ count: number; type: 'meal' | 'activity' }> = ({ count, type }) => (
  <>
    {[...Array(count)].map((_, i) => (
      type === 'meal' ? <MealSkeletonItem key={i} /> : <ActivitySkeletonItem key={i} />
    ))}
  </>
);

const MealCard: React.FC<{
  mealType: string;
  recipe?: Recipe;
  onAddMeal: () => void;
  onRecipeClick: () => void;
}> = React.memo(({ mealType, recipe, onAddMeal, onRecipeClick }) => (
    <div className="flex items-center justify-between p-3 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
      <div className="flex items-center space-x-3">
        <div className="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center">
          {recipe?.imageUrl ? (
            <img
              src={recipe.imageUrl}
              alt={recipe.title}
              className="w-full h-full object-cover rounded-lg"
            />
          ) : (
            <ChefHat className="h-6 w-6 text-gray-400" />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <h4 className="font-medium text-gray-900 capitalize text-sm">{mealType}</h4>
          {recipe ? (
            <div>
              <button
                className="text-sm text-gray-600 truncate hover:text-green-600 transition-colors text-left w-full"
                onClick={onRecipeClick}
                type="button"
              >
                {recipe.title}
              </button>              
              <div className="flex items-center space-x-2 text-xs text-gray-500 mt-1">
                <span>{recipe.prepTime ? `${recipe.prepTime} min` : 'Quick'}</span>
                <span>•</span>
                <div className="flex items-center">
                  <Leaf className="h-3 w-3 mr-1" />
                  <span>{recipe.sustainabilityScore}/100</span>
                </div>
              </div>
            </div>
          ) : (
            <p className="text-sm text-gray-500">Not planned</p>
          )}
        </div>
      </div>
      {!recipe && (
        <button
          onClick={onAddMeal}
          className="flex items-center justify-center w-8 h-8 bg-green-100 hover:bg-green-200 text-green-600 rounded-full transition-colors"
          title={`Add ${mealType}`}
        >
          <Plus className="h-4 w-4" />
        </button>
      )}
    </div>
  )
);

const DashboardSections: React.FC = () => {
  const [isQuickPlanModalOpen, setIsQuickPlanModalOpen] = useState(false);
  
  const todaysMealPlan = useDashboardStore(state => state.todaysMealPlan);
  const todaysRecipes = useDashboardStore(state => state.todaysRecipes);
  const recentMealPlans = useDashboardStore(state => state.recentMealPlans);
  const loadingTodaysMealPlan = useDashboardStore(state => state.loadingTodaysMealPlan);
  const loadingRecentActivity = useDashboardStore(state => state.loadingRecentActivity);

  const getRecipeById = useCallback(
    (recipeId: string | undefined) =>
      recipeId ? todaysRecipes.find(r => r.id === recipeId) : undefined,
    [todaysRecipes]
  );

  const handleRecipeClick = useCallback(
    (recipeId: string) => console.log(`Recipe details for ${recipeId} - Recipe detail pages will be implemented by another team member`),
    []
  );

  const handleMealPlanClick = useCallback(
    (mealPlanId: string) => console.log(`Meal plan details for ${mealPlanId} - Meal plan detail pages will be implemented by another team member`),
    []
  );

  const handleAddMeal = useCallback(
    (mealType: string) => console.log(`Add ${mealType} - Recipe browsing pages will be implemented by another team member`),
    []
  );

  const handleQuickPlan = useCallback(() => setIsQuickPlanModalOpen(true), []);

  const makeAddMealHandler = useCallback(
    (mealType: string) => () => handleAddMeal(mealType),
    [handleAddMeal]
  );

  const makeRecipeClickHandler = useCallback(
    (id?: string) => () => id && handleRecipeClick(id),
    [handleRecipeClick]
  );

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900">Today's Meals</h2>
          <Calendar className="h-5 w-5 text-gray-400" />
        </div>
        {!loadingTodaysMealPlan && (!todaysMealPlan || (!todaysMealPlan.breakfastRecipeId && !todaysMealPlan.lunchRecipeId && !todaysMealPlan.dinnerRecipeId)) && (
          <div className="text-center py-6">
            <ChefHat className="h-12 w-12 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500 mb-4">No meals planned for today</p>
            <button
              onClick={handleQuickPlan}
              className="bg-green-600 hover:bg-green-700 text-white px-6 py-3 rounded-lg font-medium transition-colors inline-flex items-center space-x-2"
            >
              <Utensils className="h-5 w-5" />
              <span>Plan Today's Meals</span>
            </button>
          </div>
        )}
        
        {loadingTodaysMealPlan ? (
          <div className="space-y-3">
            <SkeletonList count={3} type="meal" />
          </div>
        ) : todaysMealPlan && (todaysMealPlan.breakfastRecipeId || todaysMealPlan.lunchRecipeId || todaysMealPlan.dinnerRecipeId) ? (
          <div className="space-y-3">
            {MEAL_TYPES.map(mealType => (
              <MealCard
                key={mealType}
                mealType={mealType}
                recipe={getRecipeById(
                  mealType === 'breakfast' ? todaysMealPlan?.breakfastRecipeId :
                  mealType === 'lunch' ? todaysMealPlan?.lunchRecipeId :
                  mealType === 'dinner' ? todaysMealPlan?.dinnerRecipeId : undefined
                )}                onAddMeal={makeAddMealHandler(mealType)}
                onRecipeClick={makeRecipeClickHandler(todaysMealPlan?.[`${mealType}RecipeId` as keyof typeof todaysMealPlan] as string)}
              />
            ))}
          </div>
        ) : null}
        {todaysMealPlan && (todaysMealPlan.breakfastRecipeId || todaysMealPlan.lunchRecipeId || todaysMealPlan.dinnerRecipeId) && (
          <div className="mt-4 pt-4 border-t border-gray-200">
            <button
              onClick={handleQuickPlan}
              className="w-full text-green-600 hover:text-green-700 hover:bg-green-50 px-3 py-2 rounded-lg text-sm font-medium transition-colors flex items-center justify-center space-x-2"
            >
              <Plus className="h-4 w-4" />
              <span>Modify Plan</span>
            </button>
          </div>
        )}
      </div>

      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900">Sustainability Score</h2>
          <Leaf className="h-5 w-5 text-green-600" />
        </div>
        
        {loadingTodaysMealPlan ? (
          <div className="animate-pulse">
            <div className="h-16 bg-gray-200 rounded-lg mb-4"></div>
            <div className="h-4 bg-gray-200 rounded w-2/3"></div>
          </div>
        ) : todaysMealPlan ? (
          <div className="text-center">
            <div className={`inline-flex items-center justify-center w-20 h-20 rounded-full border-4 ${getSustainabilityBgColor(todaysMealPlan.dailySustainabilityScore)} mb-4`}>
              <span className={`text-3xl font-bold ${getSustainabilityColor(todaysMealPlan.dailySustainabilityScore)}`}>
                {Math.round(todaysMealPlan.dailySustainabilityScore)}
              </span>
            </div>
            <p className="text-sm text-gray-600 mb-2">Today's Impact</p>
            <div className="flex items-center justify-center text-sm text-gray-500">
              <span>
                {todaysMealPlan.totalNutrition?.calories ? 
                  `${Math.round(todaysMealPlan.totalNutrition.calories * 0.0002)} kg CO₂` : 
                  '0 kg CO₂'
                }
              </span>
            </div>
            <div className="mt-4 text-xs text-gray-400">
              {getSustainabilityMessage(todaysMealPlan.dailySustainabilityScore)}
            </div>
          </div>
        ) : (
          <div className="text-center py-8">
            <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-gray-100 border-4 border-gray-200 mb-4">
              <span className="text-3xl font-bold text-gray-400">--</span>
            </div>
            <p className="text-sm text-gray-500">No meals planned</p>
            <p className="text-xs text-gray-400 mt-2">Add meals to see your impact</p>
          </div>
        )}
      </div>

      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900">Recent Activity</h2>
          <TrendingUp className="h-5 w-5 text-gray-400" />
        </div>
        
        {loadingRecentActivity ? (
          <div className="space-y-3">
            <SkeletonList count={5} type="activity" />
          </div>
        ) : recentMealPlans.length > 0 ? (
          <div className="space-y-3">
            {recentMealPlans.slice(0, 5).map((mealPlan) => {
              const completedMeals = [
                mealPlan.breakfastRecipeId,
                mealPlan.lunchRecipeId,
                mealPlan.dinnerRecipeId
              ].filter(Boolean).length;
              
              return (
                <div
                  key={mealPlan.id}
                  className="flex items-center space-x-3 p-2 rounded-lg hover:bg-gray-50 cursor-pointer transition-colors"
                  onClick={() => handleMealPlanClick(mealPlan.id)}
                >
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${getSustainabilityBgColor(mealPlan.dailySustainabilityScore)}`}>
                    <span className={`text-sm font-semibold ${getSustainabilityColor(mealPlan.dailySustainabilityScore)}`}>
                      {Math.round(mealPlan.dailySustainabilityScore)}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-medium text-gray-900">
                        {formatDate(mealPlan.planDate)}
                      </p>
                      <div className="flex items-center space-x-1">
                        {[...Array(3)].map((_, index) => (
                          <div
                            key={index}
                            className={`w-2 h-2 rounded-full ${
                              index < completedMeals ? 'bg-green-400' : 'bg-gray-200'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                    <p className="text-xs text-gray-500">
                      {completedMeals}/3 meals planned
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-8">
            <TrendingUp className="h-12 w-12 text-gray-300 mx-auto mb-4" />
            <p className="text-sm text-gray-500 mb-2">No recent activity</p>
            <p className="text-xs text-gray-400">Start planning meals to see your history</p>
          </div>
        )}
      </div>

      <QuickPlanningModal
        isOpen={isQuickPlanModalOpen}
        onClose={() => setIsQuickPlanModalOpen(false)}
      />
    </div>
  );
};

export default DashboardSections;