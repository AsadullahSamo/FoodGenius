import api from './api';
import type {
  MealPlan,
  Recipe,
  MealPlanApiResponse,
  MealPlansListApiResponse,
  RecipeApiResponse,
  RecipesListApiResponse,
  CreateMealPlanPayload,
  UpdateMealPlanPayload,
  RecipeQueryParams,
  DashboardApiError,
  SustainabilityDataPoint,
  QuickMealSelection
} from '../types/dashboard';
import type { AxiosError } from 'axios';

const transformError = (error: AxiosError): DashboardApiError => {
  if (error.response?.data) {
    const responseData = error.response.data as any;
    return {
      message: responseData.message || 'An error occurred',
      status: error.response.status,
      field: responseData.field
    };
  }

  if (error.request) {
    return {
      message: 'Network error - please check your connection',
      status: 0
    };
  }

  return {
    message: error.message || 'An unexpected error occurred'
  };
};

const handleApiCall = async <T>(apiCall: () => Promise<{ data: { success: boolean; message?: string; data: T } }>): Promise<T> => {
  try {
    const response = await apiCall();
    if (response.data.success) {
      return response.data.data;
    }
    throw new Error(response.data.message || 'API call failed');
  } catch (error) {
    throw transformError(error as AxiosError);
  }
};

export const mealPlanApi = {
  getTodaysMealPlan: async (): Promise<MealPlan | null> => {
    const now = new Date();
    const today = new Date(now.getTime() + (5 * 60 * 60 * 1000)).toISOString().split('T')[0];

    try {
      const response = await api.get<MealPlansListApiResponse>('/meal-plans', {
        params: { limit: 50 } 
      });

      if (response.data.success && response.data.data.length > 0) {
        const todaysMealPlans = response.data.data.filter(plan => {
          const planDate = plan.planDate.split('T')[0]; 
          return planDate === today;
        });

        if (todaysMealPlans.length === 0) {
          return null;
        }

        const mostRecentPlan = todaysMealPlans.sort((a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        )[0];

        return mostRecentPlan;
      }
      return null;
    } catch (error) {
      throw transformError(error as AxiosError);
    }
  },

  getMealPlan: (id: string) =>
    handleApiCall(() => api.get<MealPlanApiResponse>(`/meal-plans/${id}`)),

  getRecentMealPlans: async (limit = 5): Promise<MealPlan[]> => {
    try {
      const response = await api.get<MealPlansListApiResponse>('/meal-plans', {
        params: { limit: limit * 2, offset: 0 }
      });

      if (response.data.success && response.data.data.length > 0) {
        const sortedPlans = response.data.data
          .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
          .slice(0, limit);

        return sortedPlans;
      }

      return [];
    } catch (error) {
      throw transformError(error as AxiosError);
    }
  },

  createMealPlan: (payload: CreateMealPlanPayload) =>
    handleApiCall(() => api.post<MealPlanApiResponse>('/meal-plans', payload)),

  updateMealPlan: async (payload: UpdateMealPlanPayload): Promise<MealPlan> => {
    const { id, ...updateData } = payload;
    return handleApiCall(() => api.put<MealPlanApiResponse>(`/meal-plans/${id}`, updateData));
  },

  deleteMealPlan: async (id: string): Promise<void> => {
    try {
      const response = await api.delete(`/meal-plans/${id}`);
      if (!response.data.success) {
        throw new Error(response.data.message || 'Failed to delete meal plan');
      }
    } catch (error) {
      throw transformError(error as AxiosError);
    }
  }
};

export const recipeApi = {
  getRecipe: (id: string) =>
    handleApiCall(() => api.get<RecipeApiResponse>(`/recipes/${id}`)),

  getRecipesByIds: async (ids: string[]): Promise<Recipe[]> => {
    const recipes = await Promise.allSettled(ids.map(id => recipeApi.getRecipe(id)));
    return recipes
      .filter((result): result is PromiseFulfilledResult<Recipe> => result.status === 'fulfilled')
      .map(result => result.value);
  },

  getRecipes: async (params: RecipeQueryParams = {}): Promise<Recipe[]> => {
    try {
      const response = await api.get<RecipesListApiResponse>('/recipes', { params });
      return response.data.success ? response.data.data : [];
    } catch (error) {
      throw transformError(error as AxiosError);
    }
  }
};

// Global variable to store AI suggestions for recipe creation
let globalAISuggestions: any[] = [];

// Function to set AI suggestions from QuickPlanningModal
export const setGlobalAISuggestions = (suggestions: any[]) => {
  globalAISuggestions = suggestions;
};

// Helper function to convert AI selections to actual recipe records
const convertAISelectionsToRecipes = async (selections: QuickMealSelection): Promise<QuickMealSelection> => {
  const processedSelections: QuickMealSelection = {};
  
  for (const [mealType, recipeId] of Object.entries(selections)) {
    if (!recipeId) {
      processedSelections[mealType as keyof QuickMealSelection] = recipeId;
      continue;
    }
    
    // Check if this is an AI-generated recipe ID
    if (recipeId.startsWith('ai-')) {
      // Find the AI suggestion
      const aiSuggestion = globalAISuggestions.find(s => s.id === recipeId);
      if (!aiSuggestion) {
        console.error(`AI suggestion not found for ID: ${recipeId}`);
        processedSelections[mealType as keyof QuickMealSelection] = undefined;
        continue;
      }
      
      // Create a real recipe from the AI suggestion
      try {
        const recipePayload = {
          title: aiSuggestion.suggestion.name,
          ingredients: aiSuggestion.suggestion.ingredients.map((ing: string) => ({
            name: ing,
            quantity: 1,
          })),
          instructions: aiSuggestion.suggestion.instructions.join('\n'),
          prepTime: 30,
          nutritionInfo: {
            calories: aiSuggestion.suggestion.calories,
            protein: aiSuggestion.suggestion.nutrition_info.protein,
            carbohydrates: aiSuggestion.suggestion.nutrition_info.carbs,
            fat: aiSuggestion.suggestion.nutrition_info.fat,
            fiber: aiSuggestion.suggestion.nutrition_info.fiber
          },
          sustainabilityScore: Math.round((aiSuggestion.suggestion.cultural_relevance_score || 0) * 100),
          carbonFootprint: 0,
          estimatedCost: aiSuggestion.suggestion.estimated_cost || 0,
          imageUrl: aiSuggestion.suggestion.image_url && !aiSuggestion.suggestion.image_url.includes('placeholder')
            ? aiSuggestion.suggestion.image_url
            : undefined
        };
        
        const createdRecipe = await handleApiCall(() => api.post('/recipes', recipePayload)) as Recipe;
        processedSelections[mealType as keyof QuickMealSelection] = createdRecipe.id;
      } catch (error) {
        console.error(`Failed to create recipe for AI suggestion ${recipeId}:`, error);
        processedSelections[mealType as keyof QuickMealSelection] = undefined;
      }
    } else {
      // Regular recipe ID, use as-is
      processedSelections[mealType as keyof QuickMealSelection] = recipeId;
    }
  }
  
  return processedSelections;
};

export const dashboardApi = {
  getDashboardData: async () => {
    const todaysMealPlan = await mealPlanApi.getTodaysMealPlan();

    let todaysRecipes: Recipe[] = [];
    if (todaysMealPlan) {
      const recipeIds = [
        todaysMealPlan.breakfastRecipeId,
        todaysMealPlan.lunchRecipeId,
        todaysMealPlan.dinnerRecipeId
      ].filter(Boolean) as string[];

      if (recipeIds.length > 0) {
        todaysRecipes = await recipeApi.getRecipesByIds(recipeIds);
      }
    }

    const recentMealPlans = await mealPlanApi.getRecentMealPlans(5);
    const trendMealPlans = await mealPlanApi.getRecentMealPlans(14);
    const sustainabilityTrend = generateSustainabilityTrend(trendMealPlans);

    return {
      todaysMealPlan,
      todaysRecipes,
      recentMealPlans,
      sustainabilityTrend
    };
  },

  createQuickMealPlan: async (selections: QuickMealSelection, options?: { budget?: number; estimatedCost?: number; culturalRegion?: string }): Promise<MealPlan> => {
    const today = new Date();
    const localDate = new Date(today.getTime() + (5 * 60 * 60 * 1000)).toISOString().split('T')[0];

    try {
      const existingMealPlan = await mealPlanApi.getTodaysMealPlan();
      
      // Convert AI recipe IDs to actual recipe IDs by creating recipe records
      const processedSelections = await convertAISelectionsToRecipes(selections);

      // Compute consistent sustainability score from actual recipes now that AI selections were converted
      let computedDailyScore: number | null = null;
      {
        const recipeIds = [
          processedSelections.breakfast,
          processedSelections.lunch,
          processedSelections.dinner
        ].filter(Boolean) as string[];
        if (recipeIds.length > 0) {
          const recs = await recipeApi.getRecipesByIds(recipeIds);
          if (recs.length > 0) {
            const total = recs.reduce((sum, r) => sum + Number(r.sustainabilityScore || 0), 0);
            computedDailyScore = Math.round(total / recs.length);
          }
        }
      }

      if (existingMealPlan) {
        const updatePayload: UpdateMealPlanPayload = {
          id: existingMealPlan.id,
          planDate: existingMealPlan.planDate,
          breakfastRecipeId: processedSelections.breakfast || null,
          lunchRecipeId: processedSelections.lunch || null,
          dinnerRecipeId: processedSelections.dinner || null,
          snacks: existingMealPlan.snacks || [],
          totalNutrition: existingMealPlan.totalNutrition || {},
          dailySustainabilityScore: computedDailyScore,
          budgetAllocated: options?.budget,
          estimatedCost: options?.estimatedCost,
          culturalRegionApplied: options?.culturalRegion
        };

        const updatedPlan = await mealPlanApi.updateMealPlan(updatePayload);
        return updatedPlan;
      } else {
        const payload: CreateMealPlanPayload = {
          planDate: localDate,
          breakfastRecipeId: processedSelections.breakfast || null,
          lunchRecipeId: processedSelections.lunch || null,
          dinnerRecipeId: processedSelections.dinner || null,
          snacks: [],
          totalNutrition: {},
          dailySustainabilityScore: computedDailyScore,
          budgetAllocated: options?.budget,
          estimatedCost: options?.estimatedCost,
          culturalRegionApplied: options?.culturalRegion
        };

        const newPlan = await mealPlanApi.createMealPlan(payload);
        return newPlan;
      }
    } catch (error) {
      throw error;
    }
  }
};

const generateSustainabilityTrend = (mealPlans: MealPlan[]): SustainabilityDataPoint[] => {
  const sortedPlans = [...mealPlans].sort((a, b) =>
    new Date(b.planDate).getTime() - new Date(a.planDate).getTime()
  );

  return sortedPlans.slice(0, 7).map(plan => ({
    date: plan.planDate,
    score: Number(plan.dailySustainabilityScore) || 0,
    carbonFootprint: Math.max(0, 10 - (Number(plan.dailySustainabilityScore) || 0) / 10)
  })).reverse();
};

export const withRetry = async <T>(
  apiCall: () => Promise<T>,
  maxRetries = 3,
  delay = 1000
): Promise<T> => {
  let lastError: DashboardApiError;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await apiCall();
    } catch (error) {
      lastError = error as DashboardApiError;

      if (lastError.status && lastError.status >= 400 && lastError.status < 500) {
        throw lastError;
      }

      if (attempt < maxRetries) {
        await new Promise(resolve => setTimeout(resolve, delay * attempt));
      }
    }
  }

  throw lastError!;
};

export default {
  mealPlan: mealPlanApi,
  recipe: recipeApi,
  dashboard: dashboardApi,
  withRetry
};