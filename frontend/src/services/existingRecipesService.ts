import api from './api';
import type { Recipe, MealPlan } from '../types/dashboard';
import type { AxiosError } from 'axios';

interface MealPlansApiResponse {
  success: boolean;
  data: MealPlan[];
  message?: string;
}

const transformError = (error: AxiosError): Error => {
  if (error.response?.data) {
    const responseData = error.response.data as any;
    return new Error(responseData.message || 'An error occurred');
  }

  if (error.request) {
    return new Error('Network error - please check your connection');
  }

  return new Error(error.message || 'An unexpected error occurred');
};

export const existingRecipesService = {
  /**
   * Fetch all unique recipes that have been used in meal plans
   * This gives us the "existing recipes" that users have actually planned/used
   */
  getExistingRecipes: async (): Promise<Recipe[]> => {
    try {
      // First, get all meal plans for the user
      const mealPlansResponse = await api.get<MealPlansApiResponse>('/meal-plans', {
        params: { limit: 1000 } // Get all meal plans
      });

      if (!mealPlansResponse.data.success) {
        throw new Error(mealPlansResponse.data.message || 'Failed to fetch meal plans');
      }

      const mealPlans = mealPlansResponse.data.data;
      
      // Extract unique recipe IDs from all meal plans
      const recipeIds = new Set<string>();
      
      mealPlans.forEach(plan => {
        if (plan.breakfastRecipeId) recipeIds.add(plan.breakfastRecipeId);
        if (plan.lunchRecipeId) recipeIds.add(plan.lunchRecipeId);
        if (plan.dinnerRecipeId) recipeIds.add(plan.dinnerRecipeId);
      });

      // Convert Set to Array and remove any null/undefined values
      const uniqueRecipeIds = Array.from(recipeIds).filter(Boolean);

      if (uniqueRecipeIds.length === 0) {
        return [];
      }

      // Fetch all unique recipes
      const recipePromises = uniqueRecipeIds.map(async (recipeId) => {
        try {
          const response = await api.get(`/recipes/${recipeId}`);
          return response.data.success ? response.data.data : null;
        } catch (error) {
          console.warn(`Failed to fetch recipe ${recipeId}:`, error);
          return null;
        }
      });

      const recipes = await Promise.allSettled(recipePromises);
      
      // Filter out failed requests and null values
      return recipes
        .filter((result): result is PromiseFulfilledResult<Recipe> => 
          result.status === 'fulfilled' && result.value !== null
        )
        .map(result => result.value)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    } catch (error) {
      throw transformError(error as AxiosError);
    }
  },

  /**
   * Get usage statistics for a recipe (how many times it's been used in meal plans)
   */
  getRecipeUsageStats: async (recipeId: string): Promise<{ usageCount: number; lastUsed: string | null }> => {
    try {
      const mealPlansResponse = await api.get<MealPlansApiResponse>('/meal-plans', {
        params: { limit: 1000 }
      });

      if (!mealPlansResponse.data.success) {
        return { usageCount: 0, lastUsed: null };
      }

      const mealPlans = mealPlansResponse.data.data;
      let usageCount = 0;
      let lastUsed: string | null = null;

      mealPlans.forEach(plan => {
        if (plan.breakfastRecipeId === recipeId || 
            plan.lunchRecipeId === recipeId || 
            plan.dinnerRecipeId === recipeId) {
          usageCount++;
          if (!lastUsed || new Date(plan.planDate) > new Date(lastUsed)) {
            lastUsed = plan.planDate;
          }
        }
      });

      return { usageCount, lastUsed };
    } catch (error) {
      console.error('Failed to get recipe usage stats:', error);
      return { usageCount: 0, lastUsed: null };
    }
  }
};

export default existingRecipesService;