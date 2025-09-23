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
  userProfile: {
    weight?: number;
    height?: number;
    age?: number;
    gender?: string;
    origin_region: string;
    area_region: string;
    daily_calorie_target?: number;
    health_goals?: string[];
    dietary_preferences?: string[];
    health_conditions?: string[];
  };
  budget: number;
  mealType: 'breakfast' | 'lunch' | 'dinner';
  existingRecipes?: any[];
}

export interface NutritionAnalysisParams {
  currentNutrition: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    fiber: number;
    vitamins?: Record<string, number>;
    minerals?: Record<string, number>;
  };
  targetNutrition: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    fiber: number;
    vitamins?: Record<string, number>;
    minerals?: Record<string, number>;
  };
  culturalPreferences: {
    origin_region: string;
    area_region: string;
    budget_max?: number;
    dietary_restrictions?: string[];
    health_conditions?: string[];
  };
}

export interface CalorieMitigationParams {
  excessCalories: number;
  userProfile: GeminiMealPlanParams['userProfile'];
  currentMeals: any[];
}

export interface GeminiServiceError {
  message: string;
  code: string;
  details?: any;
}