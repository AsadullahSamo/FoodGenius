import { create } from 'zustand';
import { dashboardApi, withRetry, recipeApi } from '../services/dashboardApiService';
import { nutritionCalculatorService } from '../services/nutritionCalculatorService';
import type {
  MealPlan,
  Recipe,
  SustainabilityDataPoint,
  QuickMealSelection,
  DashboardApiError,
  NutritionTargets,
  NutritionAnalysis
} from '../types/dashboard';
import type { User } from '../types/auth';

interface DashboardStore {
  currentUserId: string | null;
  todaysMealPlan: MealPlan | null;
  todaysRecipes: Recipe[];
  recentMealPlans: MealPlan[];
  sustainabilityTrend: SustainabilityDataPoint[];
  loading: boolean;
  error: string | null;
  loadingTodaysMealPlan: boolean;
  loadingRecentActivity: boolean;
  loadingSustainabilityTrend: boolean;
  loadingQuickPlan: boolean;
  nutritionTargets: NutritionTargets | null;
  nutritionAnalysis: NutritionAnalysis | null;
  loadingNutritionAnalysis: boolean;
  
  loadTodaysMealPlan: () => Promise<void>;
  loadRecentActivity: () => Promise<void>;
  loadSustainabilityTrend: () => Promise<void>;
  createQuickMealPlan: (meals: QuickMealSelection, options?: { budget?: number; estimatedCost?: number; culturalRegion?: string }) => Promise<void>;
  clearError: () => void;
  resetDashboard: () => void;
  checkUserAndReset: (userId: string | null) => void;
  calculateNutritionTargets: (user: User) => void;
  analyzeNutritionBalance: (recipes: Recipe[], user: User) => Promise<void>;
  predictCalorieImpact: (recipe: Recipe, user: User) => { predicted_calories: number; impact_on_daily_goal: number; recommendation: string };
}


const useDashboardStore = create<DashboardStore>((set, get) => ({
  currentUserId: null,
  todaysMealPlan: null,
  todaysRecipes: [],
  recentMealPlans: [],
  sustainabilityTrend: [],
  loading: false,
  error: null,
  loadingTodaysMealPlan: false,
  loadingRecentActivity: false,
  loadingSustainabilityTrend: false,
  loadingQuickPlan: false,
  nutritionTargets: null,
  nutritionAnalysis: null,
  loadingNutritionAnalysis: false,

  loadTodaysMealPlan: async (): Promise<void> => {
    set({ loadingTodaysMealPlan: true, error: null });

    try {
      const result = await withRetry(async () => {
        const todaysMealPlan = await dashboardApi.getDashboardData();
        return {
          mealPlan: todaysMealPlan.todaysMealPlan,
          recipes: todaysMealPlan.todaysRecipes
        };
      });

      set({
        todaysMealPlan: result.mealPlan,
        todaysRecipes: result.recipes,
        loadingTodaysMealPlan: false,
        error: null
      });
    } catch (error) {
      const dashboardError = error as DashboardApiError;
      set({
        todaysMealPlan: null,
        todaysRecipes: [],
        loadingTodaysMealPlan: false,
        error: dashboardError.message || 'Failed to load today\'s meal plan'
      });
    }
  },

  loadRecentActivity: async (): Promise<void> => {
    set({ loadingRecentActivity: true, error: null });

    try {
      const recentMealPlans = await withRetry(async () => {
        const dashboardData = await dashboardApi.getDashboardData();
        return dashboardData.recentMealPlans;
      });

      set({
        recentMealPlans,
        loadingRecentActivity: false,
        error: null
      });
    } catch (error) {
      const dashboardError = error as DashboardApiError;
      set({
        recentMealPlans: [],
        loadingRecentActivity: false,
        error: dashboardError.message || 'Failed to load recent activity'
      });
    }
  },

  loadSustainabilityTrend: async (): Promise<void> => {
    set({ loadingSustainabilityTrend: true, error: null });

    try {
      const sustainabilityTrend = await withRetry(async () => {
        const dashboardData = await dashboardApi.getDashboardData();
        return dashboardData.sustainabilityTrend;
      });

      set({
        sustainabilityTrend,
        loadingSustainabilityTrend: false,
        error: null
      });
    } catch (error) {
      const dashboardError = error as DashboardApiError;
      set({
        sustainabilityTrend: [],
        loadingSustainabilityTrend: false,
        error: dashboardError.message || 'Failed to load sustainability trend'
      });
    }
  },

  createQuickMealPlan: async (meals: QuickMealSelection, options?: { budget?: number; estimatedCost?: number; culturalRegion?: string }): Promise<void> => {
    set({ loadingQuickPlan: true, error: null });

    try {
      const updatedMealPlan = await withRetry(async () => {
        return await dashboardApi.createQuickMealPlan(meals, options);
      });
      set({
        todaysMealPlan: updatedMealPlan,
        loadingQuickPlan: false,
        error: null
      });
      
      const recipeIds = [
        updatedMealPlan.breakfastRecipeId,
        updatedMealPlan.lunchRecipeId,
        updatedMealPlan.dinnerRecipeId
      ].filter(Boolean) as string[];
      
      let updatedRecipes: Recipe[] = [];
      if (recipeIds.length > 0) {
        updatedRecipes = await recipeApi.getRecipesByIds(recipeIds);
      }
      
      set(state => ({
        ...state,
        todaysRecipes: updatedRecipes
      }));
      
      const { loadRecentActivity, loadSustainabilityTrend } = get();
      await Promise.all([
        loadRecentActivity(),
        loadSustainabilityTrend()
      ]);
      
    } catch (error) {
      const dashboardError = error as DashboardApiError;
      set({
        loadingQuickPlan: false,
        error: dashboardError.message || 'Failed to save meal plan'
      });
      throw error;
    }
  },

  clearError: (): void => {
    set({ error: null });
  },

  resetDashboard: (): void => {
    console.log('Resetting dashboard completely');
    
    set({
      currentUserId: null,
      todaysMealPlan: null,
      todaysRecipes: [],
      recentMealPlans: [],
      sustainabilityTrend: [],
      loading: false,
      error: null,
      loadingTodaysMealPlan: false,
      loadingRecentActivity: false,
      loadingSustainabilityTrend: false,
      loadingQuickPlan: false,
      nutritionTargets: null,
      nutritionAnalysis: null,
      loadingNutritionAnalysis: false,
    });
  },

  checkUserAndReset: (userId: string | null): void => {
    const currentState = get();
    console.log('Checking user change:', currentState.currentUserId, '->', userId);
    
    if (currentState.currentUserId !== userId) {
      console.log('User changed, resetting dashboard state');
      
      set({
        currentUserId: userId,
        todaysMealPlan: null,
        todaysRecipes: [],
        recentMealPlans: [],
        sustainabilityTrend: [],
        loading: false,
        error: null,
        loadingTodaysMealPlan: false,
        loadingRecentActivity: false,
        loadingSustainabilityTrend: false,
        loadingQuickPlan: false,
        nutritionTargets: null,
        nutritionAnalysis: null,
        loadingNutritionAnalysis: false,
      });
    }
  },

  calculateNutritionTargets: (user: User): void => {
    try {
      const targets = nutritionCalculatorService.calculatePersonalizedTargets(user);
      set({ nutritionTargets: targets });
    } catch (error) {
      console.error('Failed to calculate nutrition targets:', error);
      set({ nutritionTargets: null });
    }
  },

  analyzeNutritionBalance: async (recipes: Recipe[], user: User): Promise<void> => {
    set({ loadingNutritionAnalysis: true });
    
    try {
      const targets = nutritionCalculatorService.calculatePersonalizedTargets(user);
      const analysis = await nutritionCalculatorService.analyzeNutritionBalance(recipes, targets, user);
      
      set({ 
        nutritionTargets: targets,
        nutritionAnalysis: analysis,
        loadingNutritionAnalysis: false 
      });
    } catch (error) {
      console.error('Failed to analyze nutrition balance:', error);
      set({ 
        nutritionAnalysis: null,
        loadingNutritionAnalysis: false 
      });
    }
  },

  predictCalorieImpact: (recipe: Recipe, user: User) => {
    try {
      return nutritionCalculatorService.predictCalorieImpact(recipe, user);
    } catch (error) {
      console.error('Failed to predict calorie impact:', error);
      return {
        predicted_calories: recipe.nutritionInfo.calories || 0,
        impact_on_daily_goal: 0,
        recommendation: 'Unable to calculate calorie impact'
      };
    }
  }
}));

export default useDashboardStore;