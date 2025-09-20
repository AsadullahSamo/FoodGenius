import { create } from 'zustand';
import { dashboardApi, withRetry } from '../services/dashboardApiService';
import type {
  MealPlan,
  Recipe,
  SustainabilityDataPoint,
  QuickMealSelection,
  DashboardApiError
} from '../types/dashboard';

interface DashboardStore {
  todaysMealPlan: MealPlan | null;
  todaysRecipes: Recipe[];
  recentMealPlans: MealPlan[];
  sustainabilityTrend: SustainabilityDataPoint[];
  loading: boolean;
  error: string | null;
  lastRefresh: Date | null;
  loadingTodaysMealPlan: boolean;
  loadingRecentActivity: boolean;
  loadingSustainabilityTrend: boolean;
  loadingQuickPlan: boolean;
  
  loadTodaysMealPlan: () => Promise<void>;
  loadRecentActivity: () => Promise<void>;
  loadSustainabilityTrend: () => Promise<void>;
  createQuickMealPlan: (meals: QuickMealSelection) => Promise<void>;
  refreshDashboard: () => Promise<void>;
  clearError: () => void;
  shouldRefresh: () => boolean;
  invalidateCache: () => void;
}

const CACHE_DURATION = 5 * 60 * 1000;

const useDashboardStore = create<DashboardStore>((set, get) => ({
  todaysMealPlan: null,
  todaysRecipes: [],
  recentMealPlans: [],
  sustainabilityTrend: [],
  loading: false,
  error: null,
  lastRefresh: null,
  loadingTodaysMealPlan: false,
  loadingRecentActivity: false,
  loadingSustainabilityTrend: false,
  loadingQuickPlan: false,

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

  createQuickMealPlan: async (meals: QuickMealSelection): Promise<void> => {
    set({ loadingQuickPlan: true, error: null });

    try {
      const newMealPlan = await withRetry(async () => {
        return await dashboardApi.createQuickMealPlan(meals);
      });

      const { loadTodaysMealPlan, loadRecentActivity } = get();
      
      set({
        todaysMealPlan: newMealPlan,
        loadingQuickPlan: false,
        error: null
      });

      Promise.all([
        loadTodaysMealPlan(),
        loadRecentActivity()
      ]).catch(console.error);

    } catch (error) {
      const dashboardError = error as DashboardApiError;
      set({
        loadingQuickPlan: false,
        error: dashboardError.message || 'Failed to create meal plan'
      });
      throw error;
    }
  },

  refreshDashboard: async (): Promise<void> => {
    set({ loading: true, error: null });

    try {
      const dashboardData = await withRetry(async () => {
        return await dashboardApi.getDashboardData();
      });

      set({
        todaysMealPlan: dashboardData.todaysMealPlan,
        todaysRecipes: dashboardData.todaysRecipes,
        recentMealPlans: dashboardData.recentMealPlans,
        sustainabilityTrend: dashboardData.sustainabilityTrend,
        loading: false,
        error: null,
        lastRefresh: new Date()
      });
    } catch (error) {
      const dashboardError = error as DashboardApiError;
      set({
        loading: false,
        error: dashboardError.message || 'Failed to refresh dashboard'
      });
    }
  },

  clearError: (): void => {
    set({ error: null });
  },

  shouldRefresh: (): boolean => {
    const { lastRefresh } = get();
    return !lastRefresh || Date.now() - lastRefresh.getTime() > CACHE_DURATION;
  },

  invalidateCache: (): void => {
    set({ lastRefresh: null });
  }
}));

export default useDashboardStore;