import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { CulturalRecipeFilterService, culturalRecipeFilterService } from '../services/culturalRecipeFilterService';
import type { Recipe, CulturalRecipeFilter, BudgetConstraints } from '../types/dashboard';
import type { User } from '../types/auth';
import { recipeApi } from '../services/dashboardApiService';
vi.mock('../dashboardApiService', () => ({ recipeApi: { getRecipes: vi.fn() } }));
vi.mock('../aiService', () => ({ aiService: { generateCulturalMealPlan: vi.fn() } }));

describe('CulturalRecipeFilterService', () => {
  let service: CulturalRecipeFilterService;
  let mockRecipes: Recipe[];
  let mockUser: User;

  const createMockRecipe = (id: string, title: string, ingredients: string[], nutrition: any, cost: number, origin: string, area: string, extraIngredients?: string[]): Recipe => ({
    id, title, createdAt: `2024-01-0${id}T00:00:00Z`,
    ingredients: [...ingredients, ...(extraIngredients || [])].map((name, i) => ({ name, quantity: i + 1, unit: 'unit' })),
    nutritionInfo: nutrition,
    sustainabilityScore: Math.floor(Math.random() * 5) + 5,
    carbonFootprint: Math.random() * 3 + 1,
    estimated_cost: cost,
    origin_region: origin,
    area_region: area
  });

  beforeEach(() => {
    service = CulturalRecipeFilterService.getInstance();
    service.clearCache();

    mockRecipes = [
      createMockRecipe('1', 'Pakistani Biryani', ['Rice', 'Chicken', 'Spices'], 
        { calories: 650, protein: 35, carbohydrates: 75, fat: 20, fiber: 3, sugar: 5, sodium: 800 }, 25, 'Asian', 'Sindh'),
      createMockRecipe('2', 'Punjabi Dal', ['Lentils', 'Onions', 'Tomatoes'],
        { calories: 380, protein: 18, carbohydrates: 60, fat: 5, fiber: 15, sugar: 8, sodium: 400 }, 15, 'Asian', 'Punjab'),
      createMockRecipe('3', 'Italian Pasta', ['Pasta', 'Tomato Sauce', 'Cheese'],
        { calories: 520, protein: 20, carbohydrates: 80, fat: 15, fiber: 4, sugar: 12, sodium: 600 }, 30, 'European', 'Italy'),
      createMockRecipe('4', 'Expensive Asian Dish', ['Premium Rice', 'Expensive Spices'],
        { calories: 400, protein: 10, carbohydrates: 70, fat: 8, fiber: 2, sugar: 3, sodium: 300 }, 60, 'Asian', 'General'),
      createMockRecipe('5', 'High Sugar Dessert', ['Sugar', 'Flour', 'Butter'],
        { calories: 800, protein: 5, carbohydrates: 120, fat: 35, fiber: 1, sugar: 100, sodium: 200 }, 20, 'Asian', 'Sindh')
    ];

    mockUser = {
      id: 'user-1', name: 'Test User', email: 'test@example.com', createdAt: '2024-01-01T00:00:00Z',
      weight: 70, height: 175, age: 30, origin_region: 'Asian', area_region: 'Sindh',
      daily_calorie_target: 2000, dietary_preferences: ['vegetarian'], 
      health_conditions: ['diabetes'], profile_completed: true
    };

    vi.mocked(recipeApi.getRecipes).mockResolvedValue(mockRecipes);
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('filterRecipes', () => {
    it('should filter recipes by cultural preferences', async () => {
      const filter: CulturalRecipeFilter = {
        origin_region: 'Asian',
        area_region: 'Sindh'
      };

      const result = await service.filterRecipes(filter);

      expect(result.recipes).toHaveLength(3); // Pakistani Biryani, High Sugar Dessert, and Expensive Asian Dish
      expect(result.recipes[0].area_region).toBe('Sindh');
      expect(result.culturalMatch).toBe(true);
      expect(result.fallbackUsed).toBe(false);
    });

    it('should filter recipes by budget constraints', async () => {
      const filter: CulturalRecipeFilter = {
        origin_region: 'Asian',
        area_region: 'General',
        budget_max: 30
      };

      const result = await service.filterRecipes(filter);

      expect(result.recipes.every(recipe => (recipe.estimated_cost || 0) <= 30)).toBe(true);
      expect(result.budgetCompliant).toBe(true);
    });

    it('should filter recipes by dietary restrictions', async () => {
      const filter: CulturalRecipeFilter = {
        origin_region: 'Asian',
        area_region: 'General',
        dietary_restrictions: ['vegetarian']
      };

      const result = await service.filterRecipes(filter);

      // Should exclude recipes with chicken/meat
      expect(result.recipes.every(recipe => 
        !recipe.ingredients.some(ing => 
          ing.name.toLowerCase().includes('chicken') || 
          ing.name.toLowerCase().includes('meat')
        )
      )).toBe(true);
    });

    it('should filter recipes by health conditions', async () => {
      const filter: CulturalRecipeFilter = {
        origin_region: 'Asian',
        area_region: 'General',
        health_conditions: ['diabetes']
      };

      const result = await service.filterRecipes(filter);

      // Should exclude high sugar recipes
      expect(result.recipes.every(recipe => 
        (recipe.nutritionInfo.sugar || 0) <= 20
      )).toBe(true);
    });

    it('should apply pagination correctly', async () => {
      const filter: CulturalRecipeFilter = {
        origin_region: 'Asian',
        area_region: 'General'
      };

      const result = await service.filterRecipes(filter, { limit: 2, offset: 1 });

      expect(result.recipes).toHaveLength(2);
      expect(result.totalCount).toBeGreaterThan(2); // Total should be more than returned
    });

    it('should sort recipes by cost', async () => {
      const filter: CulturalRecipeFilter = {
        origin_region: 'Asian',
        area_region: 'General'
      };

      const result = await service.filterRecipes(filter, { 
        sortBy: 'cost', 
        sortOrder: 'asc' 
      });

      // Check if recipes are sorted by cost in ascending order
      for (let i = 1; i < result.recipes.length; i++) {
        const prevCost = result.recipes[i - 1].estimated_cost || 0;
        const currentCost = result.recipes[i].estimated_cost || 0;
        expect(prevCost).toBeLessThanOrEqual(currentCost);
      }
    });

    it('should sort recipes by cultural relevance', async () => {
      const filter: CulturalRecipeFilter = {
        origin_region: 'Asian',
        area_region: 'Sindh'
      };

      const result = await service.filterRecipes(filter, { 
        sortBy: 'cultural_relevance', 
        sortOrder: 'desc' 
      });

      // Recipes with exact area_region match should come first
      expect(result.recipes[0].area_region).toBe('Sindh');
    });
  });

  describe('filterRecipesForUser', () => {
    it('should filter recipes based on user profile', async () => {
      const budgetConstraints: BudgetConstraints = {
        daily_budget: 25,
        currency: 'USD'
      };

      const result = await service.filterRecipesForUser(mockUser, budgetConstraints);

      expect(result.recipes.every(recipe => 
        recipe.origin_region === 'Asian' && 
        (recipe.estimated_cost || 0) <= 25
      )).toBe(true);
      expect(result.filterApplied.origin_region).toBe('Asian');
      expect(result.filterApplied.area_region).toBe('Sindh');
    });

    it('should use default values for missing user profile data', async () => {
      const incompleteUser: User = {
        id: 'user-2',
        name: 'Incomplete User',
        email: 'incomplete@example.com',
        createdAt: '2024-01-01T00:00:00Z'
      };

      const result = await service.filterRecipesForUser(incompleteUser);

      expect(result.filterApplied.origin_region).toBe('General'); // Default fallback
      expect(result.filterApplied.area_region).toBe('General');
    });
  });

  describe('getCulturalRecipes', () => {
    it('should get recipes for specific cultural criteria', async () => {
      const recipes = await service.getCulturalRecipes('Asian', 'Punjab', 10);

      expect(recipes).toHaveLength(2); // Punjab recipe and General Asian recipe
      expect(recipes.some(recipe => recipe.area_region === 'Punjab')).toBe(true);
    });
  });

  describe('getBudgetFriendlyRecipes', () => {
    it('should get recipes within budget', async () => {
      const recipes = await service.getBudgetFriendlyRecipes(20);

      expect(recipes.every(recipe => (recipe.estimated_cost || 0) <= 20)).toBe(true);
    });

    it('should apply cultural filter with budget', async () => {
      const culturalFilter = {
        origin_region: 'Asian',
        area_region: 'Sindh'
      };

      const recipes = await service.getBudgetFriendlyRecipes(30, culturalFilter);

      expect(recipes.every(recipe => 
        recipe.origin_region === 'Asian' && 
        (recipe.estimated_cost || 0) <= 30
      )).toBe(true);
    });
  });

  describe('fallback mechanisms', () => {
    it('should use AI fallback when no recipes found', async () => {
      // Mock empty recipe response
      vi.mocked(recipeApi.getRecipes).mockResolvedValue([]);

      // Mock AI service response
      const mockAISuggestions = [
        {
          name: 'AI Generated Recipe',
          description: 'AI generated cultural recipe',
          ingredients: ['Rice', 'Spices'],
          instructions: ['Cook rice', 'Add spices'],
          calories: 400,
          estimated_cost: 20,
          cultural_relevance_score: 8,
          nutrition_info: {
            protein: 15,
            carbs: 60,
            fat: 8,
            fiber: 4
          },
          image_url: 'https://example.com/image.jpg'
        }
      ];
      const { aiService } = await import('../services/aiService');
      vi.mocked(aiService.generateCulturalMealPlan).mockResolvedValue(mockAISuggestions);

      const filter: CulturalRecipeFilter = {
        origin_region: 'NonExistent',
        area_region: 'Region'
      };

      const result = await service.filterRecipes(filter);

      expect(result.fallbackUsed).toBe(true);
      expect(result.recipes).toHaveLength(1);
      expect(result.recipes[0].title).toBe('AI Generated Recipe');
    });

    it('should use mock fallback when AI fails', async () => {
      // Mock empty recipe response
      vi.mocked(recipeApi.getRecipes).mockResolvedValue([]);

      // Mock AI service failure
      const { aiService } = await import('../services/aiService');
      vi.mocked(aiService.generateCulturalMealPlan).mockRejectedValue(new Error('AI service failed'));

      const filter: CulturalRecipeFilter = {
        origin_region: 'NonExistent',
        area_region: 'Region'
      };

      const result = await service.filterRecipes(filter);

      expect(result.fallbackUsed).toBe(true);
      expect(result.recipes).toHaveLength(3); // Mock fallback recipes
      expect(result.recipes[0].title).toContain('Traditional');
    });
  });

  describe('caching', () => {
    it('should cache recipe data', async () => {
      const filter: CulturalRecipeFilter = {
        origin_region: 'Asian',
        area_region: 'General'
      };

      // First call
      await service.filterRecipes(filter);
      expect(recipeApi.getRecipes).toHaveBeenCalledTimes(1);

      // Second call should use cache
      await service.filterRecipes(filter);
      expect(recipeApi.getRecipes).toHaveBeenCalledTimes(1); // Still 1, not 2
    });

    it('should clear cache when requested', async () => {
      const filter: CulturalRecipeFilter = {
        origin_region: 'Asian',
        area_region: 'General'
      };

      // First call
      await service.filterRecipes(filter);
      expect(recipeApi.getRecipes).toHaveBeenCalledTimes(1);

      // Clear cache
      service.clearCache();

      // Second call should fetch fresh data
      await service.filterRecipes(filter);
      expect(recipeApi.getRecipes).toHaveBeenCalledTimes(2);
    });

    it('should provide cache statistics', () => {
      const stats = service.getCacheStats();
      expect(stats).toHaveProperty('size');
      expect(stats).toHaveProperty('keys');
      expect(Array.isArray(stats.keys)).toBe(true);
    });
  });

  describe('error handling', () => {
    it('should handle API errors gracefully', async () => {
      vi.mocked(recipeApi.getRecipes).mockRejectedValue(new Error('API Error'));
      const { aiService } = await import('../services/aiService');
      vi.mocked(aiService.generateCulturalMealPlan).mockRejectedValue(new Error('AI Error'));

      const filter: CulturalRecipeFilter = {
        origin_region: 'Asian',
        area_region: 'General'
      };

      const result = await service.filterRecipes(filter);

      expect(result.fallbackUsed).toBe(true);
      expect(result.recipes).toHaveLength(3); // Mock fallback recipes
    });
  });

  describe('dietary restriction filtering', () => {
    it('should filter out meat for vegetarians', async () => {
      const filter: CulturalRecipeFilter = {
        origin_region: 'Asian',
        area_region: 'General',
        dietary_restrictions: ['vegetarian']
      };

      const result = await service.filterRecipes(filter);

      result.recipes.forEach(recipe => {
        const hasNonVegIngredients = recipe.ingredients.some(ingredient =>
          ['meat', 'chicken', 'beef', 'fish'].some(nonVeg =>
            ingredient.name.toLowerCase().includes(nonVeg)
          )
        );
        expect(hasNonVegIngredients).toBe(false);
      });
    });

    it('should filter out dairy for vegans', async () => {
      const filter: CulturalRecipeFilter = {
        origin_region: 'Asian',
        area_region: 'General',
        dietary_restrictions: ['vegan']
      };

      const result = await service.filterRecipes(filter);

      result.recipes.forEach(recipe => {
        const hasDairyIngredients = recipe.ingredients.some(ingredient =>
          ['dairy', 'milk', 'cheese', 'butter'].some(dairy =>
            ingredient.name.toLowerCase().includes(dairy)
          )
        );
        expect(hasDairyIngredients).toBe(false);
      });
    });

    it('should filter out gluten for gluten-free diet', async () => {
      const filter: CulturalRecipeFilter = {
        origin_region: 'European',
        area_region: 'Italy',
        dietary_restrictions: ['gluten-free']
      };

      const result = await service.filterRecipes(filter);

      result.recipes.forEach(recipe => {
        const hasGlutenIngredients = recipe.ingredients.some(ingredient =>
          ['wheat', 'flour', 'pasta'].some(gluten =>
            ingredient.name.toLowerCase().includes(gluten)
          )
        );
        expect(hasGlutenIngredients).toBe(false);
      });
    });
  });

  describe('health condition filtering', () => {
    it('should filter high sugar recipes for diabetes', async () => {
      const filter: CulturalRecipeFilter = {
        origin_region: 'Asian',
        area_region: 'General',
        health_conditions: ['diabetes']
      };

      const result = await service.filterRecipes(filter);

      result.recipes.forEach(recipe => {
        expect(recipe.nutritionInfo.sugar || 0).toBeLessThanOrEqual(20);
      });
    });

    it('should filter high sodium recipes for hypertension', async () => {
      const filter: CulturalRecipeFilter = {
        origin_region: 'Asian',
        area_region: 'General',
        health_conditions: ['hypertension']
      };

      const result = await service.filterRecipes(filter);

      result.recipes.forEach(recipe => {
        expect(recipe.nutritionInfo.sodium || 0).toBeLessThanOrEqual(1000);
      });
    });

    it('should filter high fat recipes for heart conditions', async () => {
      const filter: CulturalRecipeFilter = {
        origin_region: 'Asian',
        area_region: 'General',
        health_conditions: ['heart disease']
      };

      const result = await service.filterRecipes(filter);

      result.recipes.forEach(recipe => {
        expect(recipe.nutritionInfo.fat || 0).toBeLessThanOrEqual(30);
      });
    });
  });

  describe('singleton pattern', () => {
    it('should return the same instance', () => {
      const instance1 = CulturalRecipeFilterService.getInstance();
      const instance2 = CulturalRecipeFilterService.getInstance();
      
      expect(instance1).toBe(instance2);
    });

    it('should use the exported singleton instance', () => {
      const instance = CulturalRecipeFilterService.getInstance();
      expect(culturalRecipeFilterService).toBe(instance);
    });
  });
});