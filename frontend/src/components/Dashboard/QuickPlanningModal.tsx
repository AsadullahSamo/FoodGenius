import React, { useState, useEffect, useCallback } from 'react';
import { X, Sparkles, Leaf, Clock, ChefHat, Save, Loader2, ChevronLeft, ChevronRight, DollarSign, TrendingUp } from 'lucide-react';
import useDashboardStore from '../../stores/dashboardStore';
import { recipeApi } from '../../services/dashboardApiService';
import { culturalRecipeFilterService } from '../../services/culturalRecipeFilterService';
import useAuthStore from '../../stores/authStore';
import type { Recipe, QuickMealSelection, CulturalRecipeFilter } from '../../types/dashboard';

interface QuickPlanningModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface MealSuggestion {
  id: string;
  mealType: 'breakfast' | 'lunch' | 'dinner';
  recipe: Recipe;
  aiReason?: string;
}

const MEAL_TYPES = ['breakfast', 'lunch', 'dinner'] as const;

const getSustainabilityClasses = (score: number) => {
  if (score >= 80) return 'text-green-700 bg-green-100 border-green-300 shadow-green-100';
  if (score >= 50) return 'text-yellow-700 bg-yellow-100 border-yellow-300 shadow-yellow-100';
  return 'text-red-700 bg-red-100 border-red-300 shadow-red-100';
};

const getSustainabilityIcon = (score: number) => {
  if (score >= 80) return '🌱';
  if (score >= 50) return '🌿';
  return '🔶';
};

const getSustainabilityLabel = (score: number) => {
  if (score >= 80) return 'Excellent environmental impact';
  if (score >= 50) return 'Good environmental impact';
  return 'Needs improvement';
};

const QuickPlanningModal: React.FC<QuickPlanningModalProps> = ({ isOpen, onClose }) => {
  const { createQuickMealPlan, loadingQuickPlan, todaysMealPlan } = useDashboardStore();
  const { user } = useAuthStore();
  
  const [selectedMeals, setSelectedMeals] = useState<QuickMealSelection>({});
  const [suggestions, setSuggestions] = useState<MealSuggestion[]>([]);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const [combinedScore, setCombinedScore] = useState(0);
  const [currentPage, setCurrentPage] = useState<{[key: string]: number}>({ breakfast: 0, lunch: 0, dinner: 0 });
  const [budget, setBudget] = useState<number>(50);
  const [totalEstimatedCost, setTotalEstimatedCost] = useState<number>(0);
  const [budgetWarning, setBudgetWarning] = useState<boolean>(false);
  const [culturalFilter, setCulturalFilter] = useState<CulturalRecipeFilter | null>(null);
  const RECIPES_PER_PAGE = 10;

  // Load culturally filtered meal suggestions
  const loadSuggestions = useCallback(async () => {
    setLoadingSuggestions(true);
    try {
      let filteredRecipes: Recipe[] = [];
      
      if (user && culturalFilter) {
        const result = await culturalRecipeFilterService.filterRecipes(culturalFilter, { limit: 50 });
        filteredRecipes = result.recipes;
      } else {
        filteredRecipes = await recipeApi.getRecipes({ limit: 50 });
      }
      
      if (filteredRecipes.length === 0) {
        setSuggestions([]);
        return;
      }

      const mockSuggestions: MealSuggestion[] = [];
      
      filteredRecipes.forEach(recipe => {
        ['breakfast', 'lunch', 'dinner'].forEach(mealType => {
          mockSuggestions.push({
            id: `${mealType}-${recipe.id}`,
            mealType: mealType as 'breakfast' | 'lunch' | 'dinner',
            recipe,
            aiReason: mealType === 'breakfast' ? 'Start your day right' : 
                     mealType === 'lunch' ? 'Perfect midday fuel' : 
                     'End your day well'
          });
        });
      });

      setSuggestions(mockSuggestions);
    } catch (error) {
      console.error('Failed to load meal suggestions:', error);
      setSuggestions([]);
    } finally {
      setLoadingSuggestions(false);
    }
  }, [user, culturalFilter, budget]);

  useEffect(() => {
    const selectedRecipeIds = Object.values(selectedMeals).filter(Boolean);
    
    if (selectedRecipeIds.length === 0) {
      setCombinedScore(0);
      setTotalEstimatedCost(0);
      setBudgetWarning(false);
      return;
    }

    // Find all selected recipes from suggestions
    const selectedRecipes = selectedRecipeIds
      .map(recipeId => suggestions.find(s => s.recipe.id === recipeId)?.recipe)
      .filter(Boolean) as Recipe[];
    
    if (selectedRecipes.length === 0) {
      setCombinedScore(0);
      setTotalEstimatedCost(0);
      setBudgetWarning(false);
      return;
    }

    // Calculate weighted average based on actual selected recipes
    const totalScore = selectedRecipes.reduce((sum, recipe) => sum + Number(recipe.sustainabilityScore || 0), 0);
    const avgScore = totalScore / selectedRecipes.length;
    setCombinedScore(Math.round(avgScore));

    // Calculate total estimated cost
    const totalCost = selectedRecipes.reduce((sum, recipe) => sum + (recipe.estimated_cost || 0), 0);
    setTotalEstimatedCost(totalCost);
    setBudgetWarning(totalCost > budget);
  }, [selectedMeals, suggestions, budget]);

  useEffect(() => {
    if (isOpen) {
      if (todaysMealPlan) {
        setSelectedMeals({
          breakfast: todaysMealPlan.breakfastRecipeId || undefined,
          lunch: todaysMealPlan.lunchRecipeId || undefined,
          dinner: todaysMealPlan.dinnerRecipeId || undefined
        });
        setBudget(todaysMealPlan.budget_allocated || 50);
      } else {
        setSelectedMeals({});
        setBudget(50);
      }
    }
  }, [isOpen, todaysMealPlan]);

  useEffect(() => {
    if (isOpen && user) {
      const filter: CulturalRecipeFilter = {
        origin_region: user.origin_region || 'General',
        area_region: user.area_region || 'General',
        budget_max: budget,
        dietary_restrictions: user.dietary_preferences,
        health_conditions: user.health_conditions
      };
      setCulturalFilter(filter);
    }
  }, [isOpen, user, budget]);

  useEffect(() => {
    if (isOpen) {
      loadSuggestions();
    }
  }, [isOpen, loadSuggestions]);

  const handleMealSelect = useCallback((mealType: 'breakfast' | 'lunch' | 'dinner', recipeId: string) => {
    setSelectedMeals(prev => ({
      ...prev,
      [mealType]: prev[mealType] !== recipeId ? recipeId : undefined
    }));
  }, []);

  const handlePageChange = useCallback((mealType: string, direction: 'prev' | 'next') => {
    setCurrentPage(prev => {
      const mealSuggestions = suggestions.filter(s => s.mealType === mealType);
      const totalPages = Math.ceil(mealSuggestions.length / RECIPES_PER_PAGE);
      const currentPageNum = prev[mealType] || 0;
      
      let newPage = currentPageNum;
      if (direction === 'next' && currentPageNum < totalPages - 1) {
        newPage = currentPageNum + 1;
      } else if (direction === 'prev' && currentPageNum > 0) {
        newPage = currentPageNum - 1;
      }
      
      return { ...prev, [mealType]: newPage };
    });
  }, [suggestions, RECIPES_PER_PAGE]);

  const handleSave = useCallback(async () => {
    try {
      await createQuickMealPlan(selectedMeals, { budget, estimatedCost: totalEstimatedCost, culturalRegion: culturalFilter?.area_region });
      onClose();
    } catch (error) {
      console.error('Failed to save meal plan:', error);
    }
  }, [selectedMeals, createQuickMealPlan, onClose, budget, totalEstimatedCost, culturalFilter]);

  const handleClose = useCallback(() => {
    setSelectedMeals({});
    setSuggestions([]);
    setCombinedScore(0);
    setLoadingSuggestions(false);
    setCurrentPage({ breakfast: 0, lunch: 0, dinner: 0 });
    onClose();
  }, [onClose]);

  if (!isOpen) return null;

  return (
      <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto px-4 py-8">
        <div className="fixed inset-0 transition-opacity bg-gray-500 bg-opacity-75" onClick={handleClose} />        
        <div className="inline-block w-full max-w-4xl my-8 overflow-hidden text-left align-middle transition-all transform bg-white shadow-xl rounded-lg max-h-[90vh] flex flex-col">
          <div className="flex items-center justify-between p-6 border-b border-gray-200 flex-shrink-0">
            <div className="flex items-center space-x-3">
              <Sparkles className="h-6 w-6 text-green-600" />
              <h2 className="text-xl font-semibold text-gray-900">Quick Meal Planning</h2>
            </div>
            <button
              onClick={handleClose}
              className="text-gray-400 hover:text-gray-600 transition-colors"
            >
              <X className="h-6 w-6" />
            </button>
          </div>

          <div className="p-6 flex-1 overflow-y-auto">
            
            <div className="mb-6 p-4 bg-gray-50 rounded-lg border border-gray-200">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center space-x-2">
                  <DollarSign className="h-5 w-5 text-green-600" />
                  <span className="font-medium text-gray-900">Daily Budget</span>
                </div>
                <div className="text-right">
                  <div className="text-lg font-bold text-gray-900">${budget.toFixed(2)}</div>
                  {totalEstimatedCost > 0 && (
                    <div className={`text-sm ${budgetWarning ? 'text-red-600' : 'text-green-600'}`}>
                      Est. ${totalEstimatedCost.toFixed(2)} {budgetWarning && '(Over budget!)'}
                    </div>
                  )}
                </div>
              </div>
              
              <div className="space-y-2">
                <input
                  type="range"
                  min="10"
                  max="200"
                  step="5"
                  value={budget}
                  onChange={(e) => setBudget(Number(e.target.value))}
                  className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                  style={{
                    background: `linear-gradient(to right, #10b981 0%, #10b981 ${((budget - 10) / (200 - 10)) * 100}%, #e5e7eb ${((budget - 10) / (200 - 10)) * 100}%, #e5e7eb 100%)`
                  }}
                />
                <div className="flex justify-between text-xs text-gray-500">
                  <span>$10</span>
                  <span>$200</span>
                </div>
              </div>
              
              {user?.origin_region && (
                <div className="mt-3 flex items-center space-x-2 text-sm text-gray-600">
                  <Sparkles className="h-4 w-4" />
                  <span>Showing recipes for {user.area_region || user.origin_region} cuisine</span>
                </div>
              )}
            </div>

            {MEAL_TYPES.some(type => selectedMeals[type]) && (
              <div className="mb-6 p-5 bg-gradient-to-r from-green-50 to-emerald-50 rounded-xl border border-green-200">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="p-2 bg-green-100 rounded-lg">
                      <Leaf className="h-5 w-5 text-green-600" />
                    </div>
                    <div>
                      <span className="font-semibold text-gray-900">Sustainability Preview</span>
                      <p className="text-sm text-gray-600">{getSustainabilityLabel(combinedScore)}</p>
                    </div>
                  </div>
                  <div className={`px-4 py-2 rounded-full text-sm font-bold border-2 shadow-sm ${getSustainabilityClasses(combinedScore)}`}>
                    <span className="mr-1">{getSustainabilityIcon(combinedScore)}</span>
                    {combinedScore}/100
                  </div>
                </div>
              </div>
            )}

            {loadingSuggestions && (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-green-600" />
                <span className="ml-3 text-gray-600">Loading AI suggestions...</span>
              </div>
            )}

            {!loadingSuggestions && suggestions.length > 0 && (
              <div className="space-y-6">
                {MEAL_TYPES.map(mealType => {
                  const mealSuggestions = suggestions.filter(s => s.mealType === mealType);
                  const selectedRecipeId = selectedMeals[mealType];
                  const currentPageNum = currentPage[mealType] || 0;
                  const startIndex = currentPageNum * RECIPES_PER_PAGE;
                  const endIndex = startIndex + RECIPES_PER_PAGE;
                  const paginatedSuggestions = mealSuggestions.slice(startIndex, endIndex);
                  const totalPages = Math.ceil(mealSuggestions.length / RECIPES_PER_PAGE);
                  
                  return (
                    <div key={mealType} className="space-y-3">
                      <div className="flex items-center justify-between">
                        <h3 className="text-lg font-medium text-gray-900 capitalize flex items-center space-x-2">
                          <ChefHat className="h-5 w-5 text-gray-400" />
                          <span>{mealType}</span>
                          {selectedRecipeId && (
                            <span className="text-sm text-green-600 font-normal">✓ Selected</span>
                          )}
                        </h3>
                        
                        {totalPages > 1 && (
                          <div className="flex items-center space-x-2">
                            <button
                              onClick={() => handlePageChange(mealType, 'prev')}
                              disabled={currentPageNum === 0}
                              className="p-1 rounded-md hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              <ChevronLeft className="h-4 w-4" />
                            </button>
                            <span className="text-sm text-gray-600">
                              {currentPageNum + 1} / {totalPages}
                            </span>
                            <button
                              onClick={() => handlePageChange(mealType, 'next')}
                              disabled={currentPageNum >= totalPages - 1}
                              className="p-1 rounded-md hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              <ChevronRight className="h-4 w-4" />
                            </button>
                          </div>
                        )}
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {paginatedSuggestions.map(suggestion => {
                          const isSelected = selectedRecipeId === suggestion.recipe.id;
                          
                          return (
                            <div
                              key={suggestion.id}
                              onClick={() => handleMealSelect(mealType, suggestion.recipe.id)}
                              className={`p-4 border-2 rounded-lg cursor-pointer transition-all hover:shadow-md ${
                                isSelected 
                                  ? 'border-green-500 bg-green-50' 
                                  : 'border-gray-200 hover:border-gray-300'
                              }`}
                            >
                              <div className="flex items-start space-x-3">
                                <div className="w-16 h-16 bg-gray-100 rounded-lg flex-shrink-0 overflow-hidden">
                                  {suggestion.recipe.imageUrl ? (
                                    <img
                                      src={suggestion.recipe.imageUrl}
                                      alt={suggestion.recipe.title}
                                      className="w-full h-full object-cover"
                                    />
                                  ) : (
                                    <div className="w-full h-full flex items-center justify-center">
                                      <ChefHat className="h-6 w-6 text-gray-400" />
                                    </div>
                                  )}
                                </div>
                                
                                <div className="flex-1 min-w-0">
                                  <h4 className="font-medium text-gray-900 truncate">
                                    {suggestion.recipe.title}
                                  </h4>
                                  
                                  <div className="flex items-center space-x-4 mt-2 text-sm text-gray-500">
                                    {suggestion.recipe.prepTime && (
                                      <div className="flex items-center space-x-1">
                                        <Clock className="h-3 w-3" />
                                        <span>{suggestion.recipe.prepTime}m</span>
                                      </div>
                                    )}
                                    <div className="flex items-center space-x-1">
                                      <Leaf className="h-3 w-3" />
                                      <span>{suggestion.recipe.sustainabilityScore}/100</span>
                                    </div>
                                    {suggestion.recipe.nutritionInfo.calories && (
                                      <span>{Math.round(suggestion.recipe.nutritionInfo.calories)} cal</span>
                                    )}
                                    {suggestion.recipe.estimated_cost && (
                                      <div className="flex items-center space-x-1">
                                        <DollarSign className="h-3 w-3" />
                                        <span>${suggestion.recipe.estimated_cost.toFixed(2)}</span>
                                      </div>
                                    )}
                                  </div>
                                  
                                  {suggestion.aiReason && (
                                    <p className="text-xs text-gray-400 mt-2 italic">
                                      {suggestion.aiReason}
                                    </p>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {!loadingSuggestions && suggestions.length === 0 && (
              <div className="text-center py-12">
                <ChefHat className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-500 mb-2">No recipe suggestions available</p>
                <p className="text-sm text-gray-400">Try adding some recipes to your collection first</p>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between p-6 border-t border-gray-200 bg-gray-50 flex-shrink-0">
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <div className="flex space-x-1">
                  {MEAL_TYPES.map((mealType) => (
                    <div
                      key={mealType}
                      className={`w-3 h-3 rounded-full ${
                        selectedMeals[mealType] ? 'bg-green-500' : 'bg-gray-300'
                      }`}
                      title={`${mealType} ${selectedMeals[mealType] ? 'selected' : 'not selected'}`}
                    />
                  ))}
                </div>
                <span className="text-sm font-medium text-gray-700">
                  {MEAL_TYPES.filter(type => selectedMeals[type]).length} of {MEAL_TYPES.length} meals selected
                </span>
              </div>
              
              {totalEstimatedCost > 0 && (
                <div className="flex items-center space-x-2">
                  <TrendingUp className={`h-4 w-4 ${budgetWarning ? 'text-red-500' : 'text-green-500'}`} />
                  <span className={`text-sm font-medium ${budgetWarning ? 'text-red-700' : 'text-green-700'}`}>
                    ${totalEstimatedCost.toFixed(2)} / ${budget.toFixed(2)}
                  </span>
                </div>
              )}
            </div>
            
            <div className="flex items-center space-x-3">
              <button
                onClick={handleClose}
                className="px-4 py-2 text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={loadingQuickPlan}
                className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center space-x-2"
              >
                {loadingQuickPlan ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4" />
                    <span>Save Meal Plan</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
  );
};

export default QuickPlanningModal;