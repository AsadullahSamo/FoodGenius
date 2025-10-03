import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { X, Sparkles, Leaf, Clock, ChefHat, Save, Loader2, ChevronLeft, ChevronRight, Wallet, TrendingUp, Zap, Globe2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import useDashboardStore from '../../stores/dashboardStore';
import { recipeApi, setGlobalAISuggestions } from '../../services/dashboardApiService';
import { culturalRecipeFilterService } from '../../services/culturalRecipeFilterService';
import { aiService } from '../../services/aiService';
import useAuthStore from '../../stores/authStore';
import NutritionAnalysisCard from './NutritionAnalysisCard';
import CalorieImpactIndicator from './CalorieImpactIndicator';
import type { Recipe, QuickMealSelection, CulturalRecipeFilter } from '../../types/dashboard';
import type { AIMealSuggestion } from '../../types/ai';
import { getRecipeStats } from '../../services/communityApiService';
import type { RecipeStats } from '../../types/community';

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

interface AISuggestion {
  id: string;
  mealType: 'breakfast' | 'lunch' | 'dinner';
  suggestion: AIMealSuggestion;
}

const MEAL_TYPES = ['breakfast', 'lunch', 'dinner'] as const;

const QuickPlanningModal: React.FC<QuickPlanningModalProps> = ({ isOpen, onClose }) => {
  const { 
    createQuickMealPlan, 
    loadingQuickPlan, 
    todaysMealPlan,
    nutritionAnalysis,
    loadingNutritionAnalysis,
    analyzeNutritionBalance,
    predictCalorieImpact
  } = useDashboardStore();
  const { user } = useAuthStore();
  
  const [selectedMeals, setSelectedMeals] = useState<QuickMealSelection>({});
  const [suggestions, setSuggestions] = useState<MealSuggestion[]>([]);
  const [aiSuggestions, setAISuggestions] = useState<AISuggestion[]>([]);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const [loadingAI, setLoadingAI] = useState(false);
  const [loadingMealTypes, setLoadingMealTypes] = useState<{[key: string]: boolean}>({ breakfast: false, lunch: false, dinner: false });
  const [currentPage, setCurrentPage] = useState<{[key: string]: number}>({ breakfast: 0, lunch: 0, dinner: 0 });
  const [budget, setBudget] = useState<number>(50);
  const [totalEstimatedCost, setTotalEstimatedCost] = useState<number>(0);
  const [budgetWarning, setBudgetWarning] = useState<boolean>(false);
  const [culturalFilter, setCulturalFilter] = useState<CulturalRecipeFilter | null>(null);
  const [activeTab, setActiveTab] = useState<'existing' | 'ai'>('ai');
  const [expandedInstructions, setExpandedInstructions] = useState<Set<string>>(new Set());
  const [socialProof, setSocialProof] = useState<Record<string, RecipeStats>>({});
  const aiRequestRef = useRef<boolean>(false);
  const aiSuccessRef = useRef<boolean>(false);
  const lastBudgetRef = useRef<number>(50);

  const budgetTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const [budgetConfirmed, setBudgetConfirmed] = useState<boolean>(false);
  const RECIPES_PER_PAGE = 10;

  const selectedSummaries = useMemo(() => {
    return MEAL_TYPES.map((mealType) => {
      const id = selectedMeals[mealType];
      if (!id) return null;
      const suggestion = suggestions.find(s => s.recipe.id === id);
      if (suggestion) {
        return {
          mealType,
          label: suggestion.recipe.title,
          recipeId: suggestion.recipe.id,
          isAi: false,
        } as const;
      }
      const ai = aiSuggestions.find(s => s.id === id);
      if (ai) {
        return {
          mealType,
          label: ai.suggestion.name,
          recipeId: null,
          isAi: true,
        } as const;
      }
      return {
        mealType,
        label: id,
        recipeId: null,
        isAi: false,
      } as const;
    }).filter(Boolean) as Array<{ mealType: typeof MEAL_TYPES[number]; label: string; recipeId: string | null; isAi: boolean }>;
  }, [selectedMeals, suggestions, aiSuggestions]);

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

  const loadAISuggestions = useCallback(async (forceReload = false, budgetOverride?: number) => {
    if (!user || !aiService.isAvailable() || loadingAI || aiRequestRef.current) return;
    if (!budgetConfirmed && !forceReload) return;
    if (aiSuccessRef.current && !forceReload) return;
    aiRequestRef.current = true;
    setLoadingAI(true);
    
    const currentBudget = budgetOverride ?? budget;
    lastBudgetRef.current = currentBudget;
    
    setLoadingMealTypes({ breakfast: true, lunch: true, dinner: true });
    
    try {
      const mealPromises = MEAL_TYPES.map(async (mealType) => {
        try {
          const suggestions = await aiService.generateCulturalMealPlan({
            userProfile: user,
            budget: currentBudget,
            mealType
          });
          
          const mealSuggestions: AISuggestion[] = suggestions.map((suggestion, index) => ({
            id: `ai-${mealType}-${index}`,
            mealType,
            suggestion
          }));
          
          setAISuggestions(prev => {
            const filtered = prev.filter(s => s.mealType !== mealType);
            return [...filtered, ...mealSuggestions];
          });
          
          setLoadingMealTypes(prev => ({ ...prev, [mealType]: false }));
          
          return mealSuggestions;
        } catch (error) {
          console.error(`Failed to load AI suggestions for ${mealType}:`, error);
          setLoadingMealTypes(prev => ({ ...prev, [mealType]: false }));
          return [];
        }
      });
      
      const allResults = await Promise.all(mealPromises);
      const allSuggestions = allResults.flat();
      
      setGlobalAISuggestions(allSuggestions);
      aiSuccessRef.current = true;
    } catch (error) {
      console.error('Failed to load AI suggestions:', error);
      setAISuggestions([]);
      setLoadingMealTypes({ breakfast: false, lunch: false, dinner: false });
    } finally {
      setLoadingAI(false);
      aiRequestRef.current = false;
    }
  }, [user, budget]);

  useEffect(() => {
    const selectedIds = Object.values(selectedMeals).filter(Boolean);
    
    if (selectedIds.length === 0) {
      setTotalEstimatedCost(0);
      setBudgetWarning(false);
      return;
    }

    let totalCost = 0;
    const selectedRecipes: Recipe[] = [];

    selectedIds.forEach(id => {
      const recipe = suggestions.find(s => s.recipe.id === id)?.recipe;
      if (recipe) {
        totalCost += recipe.estimatedCost || 0;
        selectedRecipes.push(recipe);
        return;
      }

      const aiSuggestion = aiSuggestions.find(s => s.id === id)?.suggestion;
      if (aiSuggestion) {
        totalCost += aiSuggestion.estimated_cost || 0;
        
        const aiRecipe: Recipe = {
          id: id,
          title: aiSuggestion.name,
          ingredients: aiSuggestion.ingredients.map(ing => ({ name: ing})),
          nutritionInfo: {
            calories: aiSuggestion.calories,
            protein: aiSuggestion.nutrition_info.protein,
            carbohydrates: aiSuggestion.nutrition_info.carbs,
            fat: aiSuggestion.nutrition_info.fat,
            fiber: aiSuggestion.nutrition_info.fiber
          },
          sustainabilityScore: 0,
          carbonFootprint: 0,
          createdAt: new Date().toISOString(),
          estimatedCost: aiSuggestion.estimated_cost
        };
        selectedRecipes.push(aiRecipe);
      }
    });

    setTotalEstimatedCost(totalCost);
    setBudgetWarning(totalCost > budget);
    
    if (user && selectedRecipes.length > 0) {
      analyzeNutritionBalance(selectedRecipes, user);
    }
  }, [selectedMeals, suggestions, aiSuggestions, budget, user, analyzeNutritionBalance]);

  useEffect(() => {
    if (!isOpen) return;
    const ids = selectedSummaries
      .map(entry => entry.recipeId)
      .filter((id): id is string => Boolean(id));
    const missing = ids.filter(id => !socialProof[id]);
    if (!missing.length) return;
    (async () => {
      try {
        const entries = await Promise.all(missing.map(async (id) => ({ id, stats: await getRecipeStats(id) })));
        setSocialProof(prev => {
          const next = { ...prev };
          for (const { id, stats } of entries) {
            next[id] = stats;
          }
          return next;
        });
      } catch (error) {
        console.error('Failed to load community social proof', error);
      }
    })();
  }, [isOpen, selectedSummaries, socialProof]);

  useEffect(() => {
    if (isOpen) {
      if (todaysMealPlan) {
        setSelectedMeals({
          breakfast: todaysMealPlan.breakfastRecipeId || undefined,
          lunch: todaysMealPlan.lunchRecipeId || undefined,
          dinner: todaysMealPlan.dinnerRecipeId || undefined
        });
        setBudget(todaysMealPlan.budgetAllocated || 50);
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
    if (isOpen && !aiSuccessRef.current && budgetConfirmed) {
      const initialBudget = budget;
      lastBudgetRef.current = initialBudget;
      loadAISuggestions(false, initialBudget);
    }
  }, [isOpen, loadAISuggestions, budgetConfirmed, budget]);
  
  useEffect(() => {
    if (isOpen && activeTab === 'existing' && suggestions.length === 0 && !loadingSuggestions) {
      loadSuggestions();
    }
  }, [isOpen, activeTab, suggestions.length, loadingSuggestions, loadSuggestions]);
  
  useEffect(() => {
    if (!isOpen || !aiSuccessRef.current) return;
    
    const budgetDifference = Math.abs(budget - lastBudgetRef.current);
    const significantChange = budgetDifference >= 10;
    
    if (significantChange) {
      if (budgetTimeoutRef.current) {
        clearTimeout(budgetTimeoutRef.current);
      }
      
      console.log(`Budget changed from $${lastBudgetRef.current} to $${budget} - refreshing AI suggestions`);
      setLoadingAI(true);
      setAISuggestions([]);
      
      budgetTimeoutRef.current = setTimeout(() => {
        aiSuccessRef.current = false;
        loadAISuggestions(true);
      }, 1000);
    }
    
    return () => {
      if (budgetTimeoutRef.current) {
        clearTimeout(budgetTimeoutRef.current);
      }
    };
  }, [budget, isOpen, loadAISuggestions]);

  const handleMealSelect = useCallback((mealType: 'breakfast' | 'lunch' | 'dinner', recipeId: string) => {
    setSelectedMeals(prev => ({
      ...prev,
      [mealType]: prev[mealType] !== recipeId ? recipeId : undefined
    }));
  }, []);

  const handleAISelect = useCallback((mealType: 'breakfast' | 'lunch' | 'dinner', suggestionId: string) => {
    setSelectedMeals(prev => ({
      ...prev,
      [mealType]: prev[mealType] !== suggestionId ? suggestionId : undefined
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
      const safeBudget = Math.max(budget || 50, 10);
      await createQuickMealPlan(selectedMeals, { 
        budget: safeBudget, 
        estimatedCost: totalEstimatedCost, 
        culturalRegion: culturalFilter?.area_region
      });
      onClose();
    } catch (error) {
      console.error('Failed to save meal plan:', error);
    }
  }, [selectedMeals, createQuickMealPlan, onClose, budget, totalEstimatedCost, culturalFilter]);

  const toggleExpansion = useCallback((itemId: string) => {
    setExpandedInstructions(prev => {
      const newSet = new Set(prev);
      if (newSet.has(itemId)) {
        newSet.delete(itemId);
      } else {
        newSet.add(itemId);
      }
      return newSet;
    });
  }, []);

  const handleClose = useCallback(() => {
    aiRequestRef.current = false;
    aiSuccessRef.current = false;
    
    setSelectedMeals({});
    setSuggestions([]);
    setAISuggestions([]);
    setLoadingSuggestions(false);
    setLoadingAI(false);
    setLoadingMealTypes({ breakfast: false, lunch: false, dinner: false });
    setCurrentPage({ breakfast: 0, lunch: 0, dinner: 0 });
    setActiveTab('ai');
    setExpandedInstructions(new Set());
    setBudgetConfirmed(false);
    
    if (budgetTimeoutRef.current) {
      clearTimeout(budgetTimeoutRef.current);
      budgetTimeoutRef.current = null;
    }
    
    onClose();
  }, [onClose]);

  if (!isOpen) return null;

  return (
      <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto px-4 py-8">
        <div className="fixed inset-0 transition-opacity bg-gray-500 bg-opacity-75" onClick={handleClose} />        
        <div className="inline-block w-full max-w-6xl my-8 overflow-hidden text-left align-middle transition-all transform bg-white shadow-xl rounded-lg max-h-[90vh] flex flex-col">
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
                  <Wallet className="h-5 w-5 text-green-600" />
                  <span className="font-medium text-gray-900">Daily Budget</span>
                </div>
                <div className="text-right">
                  <div className="text-lg font-bold text-gray-900">{new Intl.NumberFormat('en-US', { style: 'currency', currency: (user?.currency || 'USD') }).format(budget)}</div>
                  {totalEstimatedCost > 0 && (
                    <div className={`text-sm ${budgetWarning ? 'text-red-600' : 'text-green-600'}`}>
                      Est. ${totalEstimatedCost.toFixed(2)} {budgetWarning && '(Over budget!)'}
                    </div>
                  )}
                </div>
              </div>
              
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={0}
                    step={1}
                    value={Number.isFinite(budget) ? budget : 0}
                    onChange={(e) => setBudget(Math.max(Number(e.target.value || 0), 0))}
                    disabled={loadingAI}
                    className={`w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-colors ${loadingAI ? 'opacity-50 cursor-not-allowed' : ''}`}
                    placeholder="Enter your daily budget"
                    aria-label="Daily budget"
                  />
                </div>
              </div>
              
              {!budgetConfirmed && (
                <div className="mt-3 flex items-center justify-center">
                  <button
                    onClick={() => { setBudgetConfirmed(true); loadAISuggestions(true, budget); }}
                    disabled={loadingAI}
                    className={`px-4 py-2 rounded-lg transition-colors flex items-center space-x-2 ${loadingAI ? 'bg-green-400 cursor-not-allowed' : 'bg-green-600 hover:bg-green-700 text-white'}`}
                  >
                    <Sparkles className="h-4 w-4" />
                    <span>Get AI Recommendations for {new Intl.NumberFormat('en-US', { style: 'currency', currency: (user?.currency || 'USD') }).format(budget)}</span>
                  </button>
                </div>
              )}
              
              {budgetConfirmed && user?.origin_region && (
                <div className="mt-3 flex items-center space-x-2 text-sm text-gray-600">
                  <Sparkles className="h-4 w-4" />
                  <span>Showing recipes for {user.area_region || user.origin_region} culture</span>
                </div>
              )}
            </div>

            {/* Tab Navigation */}
            <div className="mb-6">
              <div className="flex space-x-1 bg-gray-100 p-1 rounded-lg">
                <button
                  onClick={() => setActiveTab('ai')}
                  className={`flex-1 flex items-center justify-center space-x-2 px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                    activeTab === 'ai'
                      ? 'bg-white text-green-700 shadow-sm'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  <Zap className="h-4 w-4" />
                  <span>AI Suggestions</span>
                  {loadingAI && <Loader2 className="h-3 w-3 animate-spin" />}
                </button>
                <button
                  onClick={() => {
                    setActiveTab('existing');
                    if (suggestions.length === 0 && !loadingSuggestions) {
                      loadSuggestions();
                    }
                  }}
                  className={`flex-1 flex items-center justify-center space-x-2 px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                    activeTab === 'existing'
                      ? 'bg-white text-green-700 shadow-sm'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  <ChefHat className="h-4 w-4" />
                  <span>Existing Recipes</span>
                  {loadingSuggestions && <Loader2 className="h-3 w-3 animate-spin" />}
                </button>
              </div>
            </div>


            {/* Nutrition Analysis Card */}
            <NutritionAnalysisCard
              analysis={nutritionAnalysis}
              recipes={Object.values(selectedMeals).filter(Boolean).map(id => {
                const recipe = suggestions.find(s => s.recipe.id === id)?.recipe;
                if (recipe) return recipe;
                
                const aiSuggestion = aiSuggestions.find(s => s.id === id)?.suggestion;
                if (aiSuggestion) {
                  return {
                    id: id,
                    title: aiSuggestion.name,
                    ingredients: aiSuggestion.ingredients.map(ing => ({ name: ing})),
                    nutritionInfo: {
                      calories: aiSuggestion.calories,
                      protein: aiSuggestion.nutrition_info.protein,
                      carbohydrates: aiSuggestion.nutrition_info.carbs,
                      fat: aiSuggestion.nutrition_info.fat,
                      fiber: aiSuggestion.nutrition_info.fiber
                    },
                    sustainabilityScore: Math.round((aiSuggestion.cultural_relevance_score || 0) * 100),
                    carbonFootprint: 0,
                    createdAt: new Date().toISOString(),
                    estimated_cost: aiSuggestion.estimated_cost
                  } as Recipe;
                }
                return null;
              }).filter(Boolean) as Recipe[]}
              user={user}
              loading={loadingNutritionAnalysis}
              className="mb-6"
            />

            {/* AI Suggestions Tab */}
            {activeTab === 'ai' && (
              <>
                {!budgetConfirmed && (
                  <div className="text-center py-12">
                    <Sparkles className="h-12 w-12 text-green-300 mx-auto mb-4" />
                    <p className="text-gray-600 mb-2">Set your budget to get AI recommendations</p>
                    <p className="text-sm text-gray-400">Use the slider above and click "Get AI Recommendations"</p>
                  </div>
                )}
                
                {budgetConfirmed && loadingAI && (
                  <div className="flex items-center justify-center py-12">
                    <Loader2 className="h-8 w-8 animate-spin text-green-600" />
                    <span className="ml-3 text-gray-600">Generating AI suggestions...</span>
                  </div>
                )}

                {budgetConfirmed && (
                  <div className="space-y-6">
                    {MEAL_TYPES.map(mealType => {
                      const mealSuggestions = aiSuggestions.filter(s => s.mealType === mealType);
                      const selectedId = selectedMeals[mealType];
                      const isLoadingMealType = loadingMealTypes[mealType];
                      const isAnyMealTypeLoading = Object.values(loadingMealTypes).some(loading => loading);
                      
                      return (
                        <div key={mealType} className="space-y-4">
                          <h3 className="text-lg font-medium text-gray-900 capitalize flex items-center space-x-2">
                            <Zap className="h-5 w-5 text-green-600" />
                            <span>{mealType}</span>
                            {isLoadingMealType && <Loader2 className="h-4 w-4 animate-spin text-green-600" />}
                            {selectedId && mealSuggestions.some(s => s.id === selectedId) && (
                              <span className="text-sm text-green-600 font-normal">✓ Selected</span>
                            )}
                          </h3>
                          
                          {isLoadingMealType ? (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                              {[1, 2].map((index) => (
                                <div key={index} className="animate-pulse border-2 border-gray-200 rounded-xl p-6">
                                  <div className="flex items-start space-x-4 mb-4">
                                    <div className="w-20 h-20 bg-gray-200 rounded-xl flex-shrink-0"></div>
                                    <div className="flex-1">
                                      <div className="h-6 bg-gray-200 rounded w-3/4 mb-2"></div>
                                      <div className="h-4 bg-gray-200 rounded w-full mb-1"></div>
                                      <div className="h-4 bg-gray-200 rounded w-2/3"></div>
                                    </div>
                                  </div>
                                  <div className="grid grid-cols-4 gap-2 mb-4">
                                    {[1, 2, 3, 4].map((i) => (
                                      <div key={i} className="h-12 bg-gray-200 rounded-lg"></div>
                                    ))}
                                  </div>
                                  <div className="space-y-2">
                                    <div className="h-3 bg-gray-200 rounded w-full"></div>
                                    <div className="h-3 bg-gray-200 rounded w-3/4"></div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          ) : mealSuggestions.length > 0 ? (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                              {mealSuggestions.map(({ id, suggestion }) => {
                              const isSelected = selectedId === id;
                              const isDisabled = isAnyMealTypeLoading;
                              
                              return (
                                <div
                                  key={id}
                                  onClick={() => !isDisabled && handleAISelect(mealType, id)}
                                  className={`relative p-6 border-2 rounded-xl transition-all ${
                                    isDisabled 
                                      ? 'cursor-not-allowed opacity-60 border-gray-200 bg-gray-50' 
                                      : isSelected 
                                        ? 'cursor-pointer border-green-500 bg-gradient-to-br from-green-50 to-emerald-50 shadow-md hover:shadow-lg' 
                                        : 'cursor-pointer border-gray-200 hover:border-green-300 bg-white hover:shadow-lg'
                                  }`}
                                >
                                  {/* Header with image and title */}
                                  <div className="flex items-start space-x-4 mb-4">
                                    <div className="w-20 h-20 bg-gray-100 rounded-xl flex-shrink-0 overflow-hidden">
                                      {suggestion.image_url && !suggestion.image_url.includes('placeholder') ? (
                                        <img
                                          src={suggestion.image_url}
                                          alt={suggestion.name}
                                          className="w-full h-full object-cover"
                                          onError={(e) => {
                                            const target = e.target as HTMLImageElement;
                                            target.src = 'https://placehold.co/80x80/f3f4f6/9ca3af/png?text=Food';
                                            target.onerror = null; // Prevent infinite loop
                                          }}
                                        />
                                      ) : (
                                        <div className="w-full h-full flex items-center justify-center bg-gray-200 text-gray-500 text-xs">
                                          🍽️
                                        </div>
                                      )}
                                    </div>
                                    
                                    <div className="flex-1 min-w-0">
                                      <h4 className="font-semibold text-gray-900 text-lg mb-1">
                                        {suggestion.name}
                                      </h4>
                                      <p className="text-sm text-gray-600" style={{
                                        display: '-webkit-box',
                                        WebkitLineClamp: 2,
                                        WebkitBoxOrient: 'vertical',
                                        overflow: 'hidden'
                                      }}>
                                        {suggestion.description}
                                      </p>
                                    </div>
                                    
                                    {isDisabled && (
                                      <div className="absolute inset-0 bg-gray-100/50 rounded-xl flex items-center justify-center">
                                        <div className="text-gray-500 text-sm font-medium">Loading all suggestions...</div>
                                      </div>
                                    )}
                                    
                                    {isSelected && !isDisabled && (
                                      <div className="absolute top-4 right-4">
                                        <div className="w-6 h-6 bg-green-500 rounded-full flex items-center justify-center">
                                          <span className="text-white text-xs">✓</span>
                                        </div>
                                      </div>
                                    )}
                                  </div>

                                  {/* Stats Row */}
                                  <div className="flex items-center justify-between mb-4 text-sm">
                                    <div className="flex items-center space-x-4">
                                      <div className="flex items-center space-x-1 text-green-600">
                                        <Wallet className="h-4 w-4" />
                                        <span className="font-medium">{new Intl.NumberFormat('en-US', { style: 'currency', currency: (user?.currency || 'USD') }).format(suggestion.estimated_cost)}</span>
                                      </div>
                                      <CalorieImpactIndicator
                                        recipe={{
                                          id: id,
                                          title: suggestion.name,
                                          ingredients: [],
                                          nutritionInfo: { calories: suggestion.calories },
                                          sustainabilityScore: 0,
                                          carbonFootprint: 0,
                                          createdAt: ''
                                        } as Recipe}
                                        user={user}
                                        predictCalorieImpact={predictCalorieImpact}
                                      />
                                      <div className="flex items-center space-x-1 text-orange-600" title="Cultural Authenticity - How traditional this recipe is to your region">
                                        <Globe2 className="h-4 w-4" />
                                        <span className="font-medium text-xs">Authentic</span>
                                        <span className="font-medium">{Math.round(suggestion.cultural_relevance_score * 100)}%</span>
                                      </div>
                                    </div>
                                  </div>

                                  {/* Nutrition Info */}
                                  <div className="mb-4">
                                    <div className="grid grid-cols-4 gap-2 text-xs">
                                      <div className="text-center p-2 bg-blue-50 rounded-lg">
                                        <div className="font-semibold text-blue-700">{suggestion.nutrition_info.protein}g</div>
                                        <div className="text-blue-600">Protein</div>
                                      </div>
                                      <div className="text-center p-2 bg-yellow-50 rounded-lg">
                                        <div className="font-semibold text-yellow-700">{suggestion.nutrition_info.carbs}g</div>
                                        <div className="text-yellow-600">Carbs</div>
                                      </div>
                                      <div className="text-center p-2 bg-red-50 rounded-lg">
                                        <div className="font-semibold text-red-700">{suggestion.nutrition_info.fat}g</div>
                                        <div className="text-red-600">Fat</div>
                                      </div>
                                      <div className="text-center p-2 bg-green-50 rounded-lg">
                                        <div className="font-semibold text-green-700">{suggestion.nutrition_info.fiber}g</div>
                                        <div className="text-green-600">Fiber</div>
                                      </div>
                                    </div>
                                  </div>

                                  {/* Expandable Ingredients */}
                                  <div className="mb-3">
                                    <div className="flex items-center justify-between mb-2">
                                      <span className="text-xs font-medium text-gray-700">Ingredients:</span>
                                      {suggestion.ingredients.length > 4 && (
                                        <button
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            toggleExpansion(`ingredients-${id}`);
                                          }}
                                          className="text-green-600 hover:text-green-700 font-medium transition-colors text-xs"
                                        >
                                          {expandedInstructions.has(`ingredients-${id}`) 
                                            ? 'Show less' 
                                            : `Show all ${suggestion.ingredients.length} ingredients`
                                          }
                                        </button>
                                      )}
                                    </div>
                                    
                                    <div className="flex flex-wrap gap-1">
                                      {(expandedInstructions.has(`ingredients-${id}`) 
                                        ? suggestion.ingredients 
                                        : suggestion.ingredients.slice(0, 4)
                                      ).map((ingredient, idx) => (
                                        <span
                                          key={idx}
                                          className="px-2 py-1 bg-gray-100 text-gray-700 rounded-full text-xs"
                                        >
                                          {ingredient}
                                        </span>
                                      ))}
                                      {!expandedInstructions.has(`ingredients-${id}`) && suggestion.ingredients.length > 4 && (
                                        <span className="px-2 py-1 bg-gray-100 text-gray-500 rounded-full text-xs">
                                          +{suggestion.ingredients.length - 4} more
                                        </span>
                                      )}
                                    </div>
                                  </div>

                                  {/* Expandable Instructions */}
                                  <div className="text-xs text-gray-600">
                                    <div className="flex items-center justify-between mb-2">
                                      <span className="font-medium">Instructions:</span>
                                      {suggestion.instructions.length > 1 && (
                                        <button
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            toggleExpansion(id);
                                          }}
                                          className="text-green-600 hover:text-green-700 font-medium transition-colors"
                                        >
                                          {expandedInstructions.has(id) 
                                            ? 'Show less' 
                                            : `Show all ${suggestion.instructions.length} steps`
                                          }
                                        </button>
                                      )}
                                    </div>
                                    
                                    <div className="space-y-1">
                                      {expandedInstructions.has(id) ? (
                                        // Show all instructions when expanded
                                        suggestion.instructions.map((instruction, idx) => (
                                          <div key={idx} className="flex items-start space-x-2">
                                            <span className="font-medium text-green-600 flex-shrink-0">
                                              {idx + 1}.
                                            </span>
                                            <span className="text-gray-700">{instruction}</span>
                                          </div>
                                        ))
                                      ) : (
                                        // Show preview when collapsed
                                        <div className="flex items-start space-x-2">
                                          <span className="font-medium text-green-600 flex-shrink-0">1.</span>
                                          <span className="text-gray-700">
                                            {suggestion.instructions[0]?.substring(0, 80)}
                                            {suggestion.instructions[0]?.length > 80 && '...'}
                                            {suggestion.instructions.length > 1 && (
                                              <span className="text-green-600 ml-1">
                                                (+{suggestion.instructions.length - 1} more)
                                              </span>
                                            )}
                                          </span>
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              );
                              })}
                            </div>
                          ) : !isLoadingMealType && mealSuggestions.length === 0 ? (
                            <div className="text-center py-8 border-2 border-dashed border-gray-200 rounded-xl">
                              <Zap className="h-8 w-8 text-gray-300 mx-auto mb-2" />
                              <p className="text-gray-500 text-sm">No suggestions available for {mealType}</p>
                            </div>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                )}

                {budgetConfirmed && !loadingAI && aiSuggestions.length === 0 && (
                  <div className="text-center py-12">
                    <Zap className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                    <p className="text-gray-500 mb-2">No AI suggestions available</p>
                    <p className="text-sm text-gray-400">Complete your profile to get personalized suggestions</p>
                  </div>
                )}
              </>
            )}

            {/* Existing Recipes Tab */}
            {activeTab === 'existing' && (
              <>
                {loadingSuggestions && (
                  <div className="flex items-center justify-center py-12">
                    <Loader2 className="h-8 w-8 animate-spin text-green-600" />
                    <span className="ml-3 text-gray-600">Loading existing recipes...</span>
                  </div>
                )}

                {!loadingSuggestions && suggestions.length > 0 && (
              <div className="space-y-6">
                {MEAL_TYPES.map(mealType => {
                  const mealSuggestions = suggestions.filter(s => s.mealType === mealType);
                  const selectedRecipeId = selectedMeals[mealType];
                  const currentPageNum = currentPage[mealType] || 0;
                  const isAnyMealTypeLoading = Object.values(loadingMealTypes).some(loading => loading);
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
                          const isDisabled = isAnyMealTypeLoading;
                          
                          return (
                            <div
                              key={suggestion.id}
                              onClick={() => !isDisabled && handleMealSelect(mealType, suggestion.recipe.id)}
                              className={`p-4 border-2 rounded-lg transition-all ${
                                isDisabled 
                                  ? 'cursor-not-allowed opacity-60 border-gray-200 bg-gray-50'
                                  : isSelected 
                                    ? 'cursor-pointer border-green-500 bg-green-50 hover:shadow-md' 
                                    : 'cursor-pointer border-gray-200 hover:border-gray-300 hover:shadow-md'
                              }`}
                            >
                              {isDisabled && (
                                <div className="absolute inset-0 bg-gray-100/50 rounded-lg flex items-center justify-center z-10">
                                  <div className="text-gray-500 text-xs font-medium">Loading AI suggestions...</div>
                                </div>
                              )}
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
                                    {suggestion.recipe.estimatedCost && (
                                      <div className="flex items-center space-x-1">
                                        <Wallet className="h-3 w-3" />
                                        <span>${suggestion.recipe.estimatedCost.toFixed(2)}</span>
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
              </>
            )}

            {selectedSummaries.length > 0 && (
              <section className="mt-8 rounded-3xl border border-emerald-100 bg-emerald-50/60 p-6 space-y-4" aria-label="Community insights">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-emerald-700 font-semibold">
                    <TrendingUp className="h-5 w-5" />
                    <span>Community insights</span>
                  </div>
                  <span className="text-xs text-emerald-700/80">Powered by recent reviews</span>
                </div>
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {selectedSummaries.map((summary) => {
                    const stats = summary.recipeId ? socialProof[summary.recipeId] : undefined;
                    return (
                      <article key={summary.mealType} className="rounded-2xl bg-white/70 p-4 shadow-sm border border-white/60">
                        <header className="flex items-center justify-between mb-3">
                          <div>
                            <p className="text-xs uppercase tracking-wide text-emerald-500">{summary.mealType}</p>
                            <p className="text-sm font-semibold text-gray-900">{summary.label}</p>
                          </div>
                          {summary.recipeId ? (
                            <Link to={`/recipes/${summary.recipeId}`} className="text-xs font-semibold text-emerald-600 hover:text-emerald-700">
                              Rate &amp; Review
                            </Link>
                          ) : (
                            <span className="text-[11px] text-gray-500 text-right">Rate &amp; Review once this AI recipe is saved</span>
                          )}
                        </header>
                        {summary.recipeId ? (
                          stats ? (
                            <dl className="space-y-2 text-sm text-gray-600">
                              <div className="flex items-center justify-between">
                                <dt className="font-medium text-gray-700">Avg rating</dt>
                                <dd className="font-semibold text-emerald-600">{stats.averageRating.toFixed(1)}</dd>
                              </div>
                              <div className="flex items-center justify-between">
                                <dt>Reviews</dt>
                                <dd>{stats.reviewCount}</dd>
                              </div>
                              <div className="flex items-center justify-between">
                                <dt>Helpful votes</dt>
                                <dd>{stats.helpfulVotes}</dd>
                              </div>
                              <div className="flex items-center justify-between">
                                <dt>Shares</dt>
                                <dd>{stats.shareCount}</dd>
                              </div>
                            </dl>
                          ) : (
                            <p className="text-xs text-gray-500">Loading community stats…</p>
                          )
                        ) : (
                          <p className="text-xs text-gray-500">Save this plan to unlock community stats for AI recipes.</p>
                        )}
                      </article>
                    );
                  })}
                </div>
              </section>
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