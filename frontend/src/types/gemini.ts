import { User } from './auth';
import { Recipe, CulturalRecipeFilter, NutritionInfo, NutritionTargets } from './dashboard';

export interface GeminiMealSuggestion {
  name: string;
  description: string;
  ingredients: string[];
  instructions: string[];
  estimated_cost: number;
  calories: number;
  cultural_relevance_score: number;
  nutrition_info: {
    protein: number;
    carbs: number;
    fat: number;
    fiber: number;
    vitamins?: Record<string, number>;
    minerals?: Record<string, number>;
  };
  image_url: string;
}

export interface NutritionRecommendation {
  nutrient: string;
  current_amount: number;
  recommended_amount: number;
  gap: number;
  suggested_foods: string[];
  cultural_alternatives: string[];
}

export interface MitigationSuggestion {
  type: 'portion_reduction' | 'recipe_substitution' | 'meal_replacement';
  description: string;
  calorie_reduction: number;
  alternative_recipe?: string;
  portion_adjustment?: number;
  cultural_appropriateness: number;
}

export interface GeminiMealPlanParams {
  userProfile: User;
  budget: number;
  mealType: 'breakfast' | 'lunch' | 'dinner';
  existingRecipes?: Recipe[];
}

export interface NutritionAnalysisParams {
  currentNutrition: NutritionInfo;
  targetNutrition: NutritionTargets;
  culturalPreferences: CulturalRecipeFilter;
}

export interface CalorieMitigationParams {
  excessCalories: number;
  userProfile: User;
  currentMeals: Recipe[];
}

export interface GeminiServiceError {
  message: string;
  code: string;
  details?: any;
}