export interface Ingredient {
  name: string;
  quantity: number;
  unit: string;
  co2PerUnit?: number;
}

export interface NutritionInfo {
  calories?: number;
  protein?: number;
  carbohydrates?: number;
  fat?: number;
  fiber?: number;
  sugar?: number;
  sodium?: number;
  [key: string]: number | undefined;
}

export interface SnackItem extends Pick<Ingredient, 'name' | 'quantity' | 'unit'> {
  calories?: number;
}

export interface Recipe {
  id: string;
  userId?: string;
  title: string;
  ingredients: Ingredient[];
  instructions?: string;
  prepTime?: number;
  nutritionInfo: NutritionInfo;
  sustainabilityScore: number;
  carbonFootprint: number;
  imageUrl?: string;
  createdAt: string;
}

export interface MealPlan {
  id: string;
  userId: string;
  planDate: string;
  breakfastRecipeId?: string | null;
  lunchRecipeId?: string | null;
  dinnerRecipeId?: string | null;
  snacks: SnackItem[];
  totalNutrition: NutritionInfo;
  dailySustainabilityScore: number | null;
  createdAt: string;
}

export interface SustainabilityDataPoint {
  date: string;
  score: number;
  carbonFootprint: number;
}

export type QuickMealSelection = Partial<Record<'breakfast' | 'lunch' | 'dinner', string>>;

export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

export type MealPlanApiResponse = ApiResponse<MealPlan>;
export type MealPlansListApiResponse = ApiResponse<MealPlan[]>;
export type RecipeApiResponse = ApiResponse<Recipe>;
export type RecipesListApiResponse = ApiResponse<Recipe[]>;

export interface DashboardData {
  todaysMealPlan: MealPlan | null;
  todaysRecipes: Recipe[];
  recentMealPlans: MealPlan[];
  sustainabilityTrend: SustainabilityDataPoint[];
}

export interface DashboardApiError {
  message: string;
  status?: number;
  field?: string;
}

interface BaseQueryParams {
  limit?: number;
  offset?: number;
}

export interface MealPlanQueryParams extends BaseQueryParams {
  planDate?: string;
}

export interface RecipeQueryParams extends BaseQueryParams {
  search?: string;
}

export interface CreateMealPlanPayload {
  planDate: string;
  breakfastRecipeId?: string | null;
  lunchRecipeId?: string | null;
  dinnerRecipeId?: string | null;
  snacks?: SnackItem[];
  totalNutrition?: NutritionInfo;
  dailySustainabilityScore?: number | null;
}

export interface UpdateMealPlanPayload extends Partial<CreateMealPlanPayload> {
  id: string;
}