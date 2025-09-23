import type { Recipe, CulturalRecipeFilter, BudgetConstraints } from '../types/dashboard';
import type { User } from '../types/auth';
import { recipeApi } from './dashboardApiService';
import { geminiService } from './geminiService';

export interface FilteredRecipeResult {
  recipes: Recipe[];
  totalCount: number;
  culturalMatch: boolean;
  budgetCompliant: boolean;
  fallbackUsed: boolean;
  filterApplied: CulturalRecipeFilter;
}

export interface RecipeFilterOptions {
  limit?: number;
  offset?: number;
  sortBy?: 'cultural_relevance' | 'cost' | 'sustainability' | 'nutrition';
  sortOrder?: 'asc' | 'desc';
}

export class CulturalRecipeFilterService {
  private static instance: CulturalRecipeFilterService;
  private readonly recipeCache = new Map<string, Recipe[]>();
  private readonly cacheExpiry = new Map<string, number>();
  private readonly CACHE_DURATION = 5 * 60 * 1000;

  static getInstance(): CulturalRecipeFilterService {
    return this.instance ??= new CulturalRecipeFilterService();
  }

  async filterRecipes(filter: CulturalRecipeFilter, options: RecipeFilterOptions = {}): Promise<FilteredRecipeResult> {
    try {
      let recipes = await this.getAllRecipes();
      const culturalRecipes = this.applyCulturalFilter(recipes, filter);

      recipes = culturalRecipes;
      if (filter.budget_max) recipes = this.applyBudgetFilter(recipes, filter.budget_max);
      if (filter.dietary_restrictions?.length) recipes = this.applyDietaryFilter(recipes, filter.dietary_restrictions);
      if (filter.health_conditions?.length) recipes = this.applyHealthFilter(recipes, filter.health_conditions);

      const sorted = this.sortRecipes(recipes, options.sortBy, options.sortOrder);
      const paginated = this.applyPagination(sorted, options.limit, options.offset);

      const result: FilteredRecipeResult = {
        recipes: paginated,
        totalCount: sorted.length,
        culturalMatch: culturalRecipes.length > 0,
        budgetCompliant: !filter.budget_max || recipes.length > 0,
        fallbackUsed: false,
        filterApplied: filter
      };

      return result.recipes.length === 0 ? this.handleNoRecipesFallback(filter, options) : result;
    } catch (error) {
      console.error('Error filtering recipes:', error);
      return this.handleNoRecipesFallback(filter, options);
    }
  }

  async filterRecipesForUser(user: User, budgetConstraints?: BudgetConstraints, options: RecipeFilterOptions = {}): Promise<FilteredRecipeResult> {
    return this.filterRecipes({
      origin_region: user.origin_region || user.area_region || 'General',
      area_region: user.area_region || 'General',
      budget_max: budgetConstraints?.daily_budget,
      dietary_restrictions: user.dietary_preferences,
      health_conditions: user.health_conditions
    }, options);
  }

  async getCulturalRecipes(originRegion: string, areaRegion: string, limit?: number): Promise<Recipe[]> {
    const result = await this.filterRecipes({ origin_region: originRegion, area_region: areaRegion }, { limit });
    return result.recipes;
  }

  async getBudgetFriendlyRecipes(maxBudget: number, culturalFilter?: Partial<CulturalRecipeFilter>, limit?: number): Promise<Recipe[]> {
    const result = await this.filterRecipes({
      origin_region: culturalFilter?.origin_region || culturalFilter?.area_region || 'General',
      area_region: culturalFilter?.area_region || 'General',
      budget_max: maxBudget,
      dietary_restrictions: culturalFilter?.dietary_restrictions,
      health_conditions: culturalFilter?.health_conditions
    }, { limit });
    return result.recipes;
  }

  private applyCulturalFilter(recipes: Recipe[], filter: CulturalRecipeFilter): Recipe[] {
    return recipes.filter(recipe =>
      (recipe.origin_region === filter.origin_region && recipe.area_region === filter.area_region) ||
      (recipe.origin_region === filter.origin_region &&
        (filter.area_region === 'General' || !recipe.area_region || recipe.area_region === 'General'))
    );
  }

  private applyBudgetFilter(recipes: Recipe[], maxBudget: number): Recipe[] {
    return recipes.filter(recipe => {
      const cost = recipe.estimated_cost || 0;
      return cost <= maxBudget;
    });
  }

  private applyDietaryFilter(recipes: Recipe[], dietaryRestrictions: string[]): Recipe[] {
    const restrictions = dietaryRestrictions.map(r => r.toLowerCase());
    const meatItems = ['meat', 'chicken', 'beef', 'fish'];
    const dairyItems = ['dairy', 'milk', 'cheese', 'butter', 'cream'];
    const glutenItems = ['wheat', 'flour', 'bread', 'pasta'];

    return recipes.filter(recipe => {
      const ingredients = recipe.ingredients.map(ing => ing.name.toLowerCase());

      return !restrictions.some(restriction => {
        if (restriction.includes('vegetarian') || restriction.includes('vegan')) {
          const hasMeat = ingredients.some(ing => meatItems.some(meat => ing.includes(meat)));
          const hasDairy = restriction.includes('vegan') &&
            ingredients.some(ing => dairyItems.some(dairy => ing.includes(dairy)) || ing.includes('egg'));
          return hasMeat || hasDairy;
        }
        if (restriction.includes('gluten-free')) {
          return ingredients.some(ing => glutenItems.some(gluten => ing.includes(gluten)));
        }
        if (restriction.includes('dairy-free')) {
          return ingredients.some(ing => dairyItems.some(dairy => ing.includes(dairy)));
        }
        return ingredients.some(ing => ing.includes(restriction));
      });
    });
  }

  private applyHealthFilter(recipes: Recipe[], healthConditions: string[]): Recipe[] {
    const conditions = healthConditions.map(c => c.toLowerCase());
    const sugarItems = ['sugar', 'syrup', 'honey'];

    return recipes.filter(recipe => {
      const ingredients = recipe.ingredients.map(ing => ing.name.toLowerCase());
      const nutrition = recipe.nutritionInfo;

      return !conditions.some(condition => {
        if (condition.includes('diabetes')) {
          return (nutrition.sugar || 0) > 20 ||
            ingredients.some(ing => sugarItems.some(sugar => ing.includes(sugar)));
        }
        if (condition.includes('hypertension') || condition.includes('blood pressure')) {
          return (nutrition.sodium || 0) > 1000;
        }
        if (condition.includes('heart')) {
          return (nutrition.fat || 0) > 30;
        }
        return false;
      });
    });
  }

  private sortRecipes(recipes: Recipe[], sortBy = 'cultural_relevance', sortOrder = 'desc'): Recipe[] {
    return [...recipes].sort((a, b) => {
      const comparisons: Record<string, number> = {
        cost: (a.estimated_cost || 0) - (b.estimated_cost || 0),
        sustainability: a.sustainabilityScore - b.sustainabilityScore,
        nutrition: (a.nutritionInfo.calories || 0) - (b.nutritionInfo.calories || 0),
        cultural_relevance: ((a.origin_region && a.area_region) ? 2 : (a.origin_region ? 1 : 0)) -
          ((b.origin_region && b.area_region) ? 2 : (b.origin_region ? 1 : 0))
      };

      const comparison = comparisons[sortBy] || 0;
      return sortOrder === 'asc' ? comparison : -comparison;
    });
  }

  private applyPagination(recipes: Recipe[], limit?: number, offset = 0): Recipe[] {
    return (!limit && !offset) ? recipes : recipes.slice(offset, limit ? offset + limit : undefined);
  }

  private async handleNoRecipesFallback(filter: CulturalRecipeFilter, _options: RecipeFilterOptions): Promise<FilteredRecipeResult> {
    try {
      const aiSuggestions = await this.getAIFallbackSuggestions(filter);
      if (aiSuggestions.length > 0) {
        return this.createFallbackResult(aiSuggestions, filter);
      }
    } catch (error) {
      console.error('AI fallback failed:', error);
    }

    console.error('Fallback mechanism failed: Using mock data as last resort');
    return this.createFallbackResult(this.getMockFallbackRecipes(filter), filter);
  }

  private createFallbackResult(recipes: Recipe[], filter: CulturalRecipeFilter): FilteredRecipeResult {
    return {
      recipes,
      totalCount: recipes.length,
      culturalMatch: false,
      budgetCompliant: true,
      fallbackUsed: true,
      filterApplied: filter
    };
  }
  private async getAIFallbackSuggestions(filter: CulturalRecipeFilter): Promise<Recipe[]> {
    const mockUser: User = {
      id: 'fallback-user',
      name: 'Fallback User',
      email: 'fallback@example.com',
      createdAt: new Date().toISOString(),
      origin_region: filter.origin_region,
      area_region: filter.area_region,
      dietary_preferences: filter.dietary_restrictions,
      health_conditions: filter.health_conditions
    };

    const aiSuggestions = await geminiService.generateCulturalMealPlan({
      userProfile: mockUser,
      budget: filter.budget_max || 50,
      mealType: 'lunch'
    });

    return aiSuggestions.map((suggestion, index) => ({
      id: `ai-suggestion-${index}`,
      title: suggestion.name,
      ingredients: suggestion.ingredients.map(ing => ({ name: ing, quantity: 1, unit: 'serving' })),
      instructions: suggestion.instructions.join('\n'),
      nutritionInfo: {
        calories: suggestion.calories,
        protein: suggestion.nutrition_info?.protein || 0,
        carbohydrates: suggestion.nutrition_info?.carbs || 0,
        fat: suggestion.nutrition_info?.fat || 0,
        fiber: suggestion.nutrition_info?.fiber || 0
      },
      sustainabilityScore: 7,
      carbonFootprint: 2.5,
      estimated_cost: suggestion.estimated_cost,
      origin_region: filter.origin_region,
      area_region: filter.area_region,
      createdAt: new Date().toISOString()
    }));
  }

  private getMockFallbackRecipes(filter: CulturalRecipeFilter): Recipe[] {
    const baseCost = filter.budget_max ? Math.min(filter.budget_max * 0.8, 25) : 15;

    return [
      {
        id: 'mock-recipe-1',
        title: `Traditional ${filter.area_region} Rice Bowl`,
        ingredients: [
          { name: 'Rice', quantity: 1, unit: 'cup' },
          { name: 'Vegetables', quantity: 2, unit: 'cups' },
          { name: 'Local Spices', quantity: 1, unit: 'tsp' }
        ],
        instructions: 'Cook rice, prepare vegetables with local spices, and serve together.',
        nutritionInfo: {
          calories: 450,
          protein: 12,
          carbohydrates: 75,
          fat: 8,
          fiber: 6
        },
        sustainabilityScore: 8,
        carbonFootprint: 1.8,
        estimated_cost: baseCost,
        origin_region: filter.origin_region,
        area_region: filter.area_region,
        createdAt: new Date().toISOString()
      },
      {
        id: 'mock-recipe-2',
        title: `${filter.origin_region} Style Lentil Curry`,
        ingredients: [
          { name: 'Lentils', quantity: 1, unit: 'cup' },
          { name: 'Onions', quantity: 1, unit: 'medium' },
          { name: 'Regional Spices', quantity: 2, unit: 'tsp' }
        ],
        instructions: 'Cook lentils with onions and regional spices until tender.',
        nutritionInfo: {
          calories: 380,
          protein: 18,
          carbohydrates: 60,
          fat: 5,
          fiber: 15
        },
        sustainabilityScore: 9,
        carbonFootprint: 1.2,
        estimated_cost: baseCost * 0.8,
        origin_region: filter.origin_region,
        area_region: filter.area_region,
        createdAt: new Date().toISOString()
      },
      {
        id: 'mock-recipe-3',
        title: `Local ${filter.area_region} Vegetable Stir-fry`,
        ingredients: [
          { name: 'Mixed Vegetables', quantity: 3, unit: 'cups' },
          { name: 'Cooking Oil', quantity: 2, unit: 'tbsp' },
          { name: 'Garlic', quantity: 3, unit: 'cloves' }
        ],
        instructions: 'Stir-fry vegetables with garlic in traditional style.',
        nutritionInfo: {
          calories: 220,
          protein: 8,
          carbohydrates: 35,
          fat: 7,
          fiber: 10
        },
        sustainabilityScore: 9,
        carbonFootprint: 0.8,
        estimated_cost: baseCost * 0.6,
        origin_region: filter.origin_region,
        area_region: filter.area_region,
        createdAt: new Date().toISOString()
      }
    ];
  }

  private async getAllRecipes(): Promise<Recipe[]> {
    const cacheKey = 'all-recipes';
    const now = Date.now();
    const cached = this.recipeCache.get(cacheKey);
    const expiry = this.cacheExpiry.get(cacheKey);

    if (cached && expiry && expiry > now) return cached;

    try {
      const recipes = await recipeApi.getRecipes({ limit: 1000 });
      this.recipeCache.set(cacheKey, recipes);
      this.cacheExpiry.set(cacheKey, now + this.CACHE_DURATION);
      return recipes;
    } catch (error) {
      console.error('Failed to fetch recipes:', error);
      if (cached) return cached;
      throw error;
    }
  }

  clearCache(): void {
    this.recipeCache.clear();
    this.cacheExpiry.clear();
  }

  getCacheStats() {
    return {
      size: this.recipeCache.size,
      keys: Array.from(this.recipeCache.keys())
    };
  }
}

export const culturalRecipeFilterService = CulturalRecipeFilterService.getInstance();