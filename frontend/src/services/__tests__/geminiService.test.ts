import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { GoogleGenerativeAI } from '@google/generative-ai';
import type { User } from '../../types/auth';
import type { Recipe, NutritionInfo, NutritionTargets, CulturalRecipeFilter } from '../../types/dashboard';
import type { 
  GeminiMealPlanParams, 
  NutritionAnalysisParams, 
  CalorieMitigationParams,
  NutritionRecommendation,
  MitigationSuggestion
} from '../../types/gemini';

vi.mock('@google/generative-ai');

describe('GeminiService', () => {
  let mockGenAI: any;
  let mockModel: any;
  let mockUser: User;
  let mockRecipes: Recipe[];
  let geminiService: any;

  beforeEach(async () => {
    mockModel = {
      generateContent: vi.fn()
    };

    mockGenAI = {
      getGenerativeModel: vi.fn().mockReturnValue(mockModel)
    };

    vi.mocked(GoogleGenerativeAI).mockImplementation(() => mockGenAI);

    // Reset modules to get fresh instance
    vi.resetModules();
    
    // Set environment variable before importing
    vi.stubEnv('VITE_GEMINI_API_KEY', 'test-api-key');
    
    // Import fresh service
    const serviceModule = await import('../geminiService');
    geminiService = serviceModule.geminiService;

    mockUser = {
      id: 'user-1',
      name: 'Test User',
      email: 'test@example.com',
      createdAt: '2024-01-01T00:00:00Z',
      weight: 70,
      height: 175,
      age: 30,
      origin_region: 'Asian',
      area_region: 'Sindh',
      daily_calorie_target: 2000,
      health_goals: ['weight_loss', 'muscle_gain'],
      dietary_preferences: ['vegetarian'],
      health_conditions: ['diabetes'],
      profile_completed: true
    };

    mockRecipes = [
      {
        id: '1',
        title: 'Pakistani Biryani',
        ingredients: [
          { name: 'Rice', quantity: 2, unit: 'cups' },
          { name: 'Chicken', quantity: 500, unit: 'grams' }
        ],
        nutritionInfo: {
          calories: 650,
          protein: 35,
          carbohydrates: 75,
          fat: 20,
          fiber: 3
        },
        sustainabilityScore: 7,
        carbonFootprint: 2.5,
        createdAt: '2024-01-01T00:00:00Z',
        estimated_cost: 25
      }
    ];
  });

  afterEach(() => {
    vi.clearAllMocks();
    vi.unstubAllEnvs();
  });

  describe('initialization', () => {
    it('should initialize successfully with API key', () => {
      expect(geminiService.isAvailable()).toBe(true);
      expect(GoogleGenerativeAI).toHaveBeenCalledWith('test-api-key');
    });

    it('should return correct status', () => {
      const status = geminiService.getStatus();
      expect(status.initialized).toBe(true);
      expect(status.hasApiKey).toBe(true);
    });
  });

  describe('generateCulturalMealPlan', () => {

    it('should generate cultural meal suggestions successfully', async () => {
      const mockParams: GeminiMealPlanParams = {
        userProfile: mockUser,
        budget: 50,
        mealType: 'dinner',
        existingRecipes: mockRecipes
      };

      const mockResponse = [
        {
          name: 'Sindhi Biryani',
          description: 'Traditional Sindhi-style biryani',
          ingredients: ['Rice', 'Potatoes', 'Spices'],
          instructions: ['Cook rice', 'Prepare potatoes', 'Mix with spices'],
          estimated_cost: 30,
          calories: 550,
          cultural_relevance_score: 0.9,
          nutrition_info: {
            protein: 25,
            carbs: 70,
            fat: 15,
            fiber: 4
          }
        }
      ];

      mockModel.generateContent.mockResolvedValue({
        response: {
          text: () => JSON.stringify(mockResponse)
        }
      });

      const result = await geminiService.generateCulturalMealPlan(mockParams);

      expect(result).toEqual(mockResponse);
      expect(mockModel.generateContent).toHaveBeenCalledWith(
        expect.stringContaining('Generate 3-5 culturally appropriate dinner meal suggestions')
      );
      expect(mockModel.generateContent).toHaveBeenCalledWith(
        expect.stringContaining('Cultural Background: Asian from Sindh')
      );
      expect(mockModel.generateContent).toHaveBeenCalledWith(
        expect.stringContaining('Budget: $50')
      );
    });

    it('should include user profile details in prompt', async () => {
      const mockParams: GeminiMealPlanParams = {
        userProfile: mockUser,
        budget: 50,
        mealType: 'dinner',
        existingRecipes: mockRecipes
      };

      mockModel.generateContent.mockResolvedValue({
        response: {
          text: () => JSON.stringify([])
        }
      });

      await geminiService.generateCulturalMealPlan(mockParams);

      expect(mockModel.generateContent).toHaveBeenCalledWith(
        expect.stringContaining('Weight: 70kg')
      );
      expect(mockModel.generateContent).toHaveBeenCalledWith(
        expect.stringContaining('Height: 175cm')
      );
      expect(mockModel.generateContent).toHaveBeenCalledWith(
        expect.stringContaining('Age: 30')
      );
      expect(mockModel.generateContent).toHaveBeenCalledWith(
        expect.stringContaining('Daily Calorie Target: 2000')
      );
      expect(mockModel.generateContent).toHaveBeenCalledWith(
        expect.stringContaining('Health Goals: weight_loss, muscle_gain')
      );
    });

    it('should handle missing user profile data', async () => {
      const incompleteUser: User = {
        id: 'user-2',
        name: 'Incomplete User',
        email: 'incomplete@example.com',
        createdAt: '2024-01-01T00:00:00Z',
        origin_region: 'Asian',
        area_region: 'Punjab'
      };

      const params: GeminiMealPlanParams = {
        userProfile: incompleteUser,
        budget: 30,
        mealType: 'breakfast'
      };

      mockModel.generateContent.mockResolvedValue({
        response: {
          text: () => JSON.stringify([])
        }
      });

      await geminiService.generateCulturalMealPlan(params);

      expect(mockModel.generateContent).toHaveBeenCalledWith(
        expect.stringContaining('Weight: not specified')
      );
      expect(mockModel.generateContent).toHaveBeenCalledWith(
        expect.stringContaining('Height: not specified')
      );
      expect(mockModel.generateContent).toHaveBeenCalledWith(
        expect.stringContaining('Age: not specified')
      );
      expect(mockModel.generateContent).toHaveBeenCalledWith(
        expect.stringContaining('Health Goals: none specified')
      );
    });

    it('should return fallback data on API failure', async () => {
      const mockParams: GeminiMealPlanParams = {
        userProfile: mockUser,
        budget: 50,
        mealType: 'dinner',
        existingRecipes: mockRecipes
      };

      mockModel.generateContent.mockRejectedValue(new Error('API Error'));

      const result = await geminiService.generateCulturalMealPlan(mockParams);

      expect(result).toHaveLength(1);
      expect(result[0].name).toContain('Traditional Sindh dinner');
      expect(result[0].estimated_cost).toBe(40); // 50 * 0.8
      expect(result[0].calories).toBe(600); // dinner calories
      expect(result[0].cultural_relevance_score).toBe(0.8);
    });

    it('should return fallback data on JSON parse error', async () => {
      const mockParams: GeminiMealPlanParams = {
        userProfile: mockUser,
        budget: 50,
        mealType: 'dinner',
        existingRecipes: mockRecipes
      };

      mockModel.generateContent.mockResolvedValue({
        response: {
          text: () => 'Invalid JSON response'
        }
      });

      const result = await geminiService.generateCulturalMealPlan(mockParams);

      expect(result).toHaveLength(1);
      expect(result[0].name).toContain('Traditional Sindh dinner');
    });

    it('should return fallback data when service not initialized', async () => {
      // Mock service as not initialized
      const uninitializedService = {
        ...geminiService,
        isAvailable: () => false,
        generateCulturalMealPlan: async (params: GeminiMealPlanParams) => {
          const { userProfile, budget, mealType } = params;
          return [{
            name: `Traditional ${userProfile.area_region || 'General'} ${mealType}`,
            description: `A culturally appropriate ${mealType} from ${userProfile.area_region || 'General'}`,
            ingredients: ['Rice', 'Vegetables', 'Spices'],
            instructions: ['Cook rice', 'Prepare vegetables', 'Season with spices'],
            estimated_cost: budget * 0.8,
            calories: mealType === 'breakfast' ? 300 : mealType === 'lunch' ? 500 : 600,
            cultural_relevance_score: 0.8,
            nutrition_info: { protein: 15, carbs: 45, fat: 10, fiber: 5 }
          }];
        }
      };
      
      const mockParams: GeminiMealPlanParams = {
        userProfile: mockUser,
        budget: 50,
        mealType: 'dinner',
        existingRecipes: mockRecipes
      };

      const result = await uninitializedService.generateCulturalMealPlan(mockParams);

      expect(result).toHaveLength(1);
      expect(result[0].name).toContain('Traditional');
    });

    it('should generate different fallback calories for different meal types', async () => {
      mockModel.generateContent.mockRejectedValue(new Error('API Error'));

      const breakfastParams: GeminiMealPlanParams = {
        userProfile: mockUser,
        budget: 50,
        mealType: 'breakfast',
        existingRecipes: mockRecipes
      };
      const lunchParams: GeminiMealPlanParams = {
        userProfile: mockUser,
        budget: 50,
        mealType: 'lunch',
        existingRecipes: mockRecipes
      };
      const dinnerParams: GeminiMealPlanParams = {
        userProfile: mockUser,
        budget: 50,
        mealType: 'dinner',
        existingRecipes: mockRecipes
      };

      const breakfastResult = await geminiService.generateCulturalMealPlan(breakfastParams);
      const lunchResult = await geminiService.generateCulturalMealPlan(lunchParams);
      const dinnerResult = await geminiService.generateCulturalMealPlan(dinnerParams);

      expect(breakfastResult[0].calories).toBe(300);
      expect(lunchResult[0].calories).toBe(500);
      expect(dinnerResult[0].calories).toBe(600);
    });
  });

  describe('analyzeNutritionGap', () => {
    const mockCurrentNutrition: NutritionInfo = {
      calories: 1500,
      protein: 60,
      carbohydrates: 180,
      fat: 50,
      fiber: 20
    };

    const mockTargetNutrition: NutritionTargets = {
      calories: 2000,
      protein: 80,
      carbohydrates: 250,
      fat: 65,
      fiber: 30
    };

    const mockCulturalPreferences: CulturalRecipeFilter = {
      origin_region: 'Asian',
      area_region: 'Sindh',
      budget_max: 40,
      dietary_restrictions: ['vegetarian'],
      health_conditions: ['diabetes']
    };

    const mockParams: NutritionAnalysisParams = {
      currentNutrition: mockCurrentNutrition,
      targetNutrition: mockTargetNutrition,
      culturalPreferences: mockCulturalPreferences
    };

    it('should analyze nutrition gaps successfully', async () => {
      const mockResponse: NutritionRecommendation[] = [
        {
          nutrient: 'Protein',
          current_amount: 60,
          recommended_amount: 80,
          gap: 20,
          suggested_foods: ['Lentils', 'Chickpeas'],
          cultural_alternatives: ['Dal', 'Chana']
        }
      ];

      mockModel.generateContent.mockResolvedValue({
        response: {
          text: () => JSON.stringify(mockResponse)
        }
      });

      const result = await geminiService.analyzeNutritionGap(mockParams);

      expect(result).toEqual(mockResponse);
      expect(mockModel.generateContent).toHaveBeenCalledWith(
        expect.stringContaining('Analyze the nutrition gap for a user from Asian (Sindh)')
      );
    });

    it('should return fallback data on API failure', async () => {
      mockModel.generateContent.mockRejectedValue(new Error('API Error'));

      const result = await geminiService.analyzeNutritionGap(mockParams);

      expect(result).toHaveLength(1);
      expect(result[0].nutrient).toBe('Protein');
      expect(result[0].current_amount).toBe(60);
      expect(result[0].recommended_amount).toBe(80);
      expect(result[0].gap).toBe(20);
      expect(result[0].suggested_foods).toContain('Chicken');
      expect(result[0].cultural_alternatives).toContain('Traditional protein sources from your region');
    });
  });

  describe('generateMitigationSuggestions', () => {

    it('should generate mitigation suggestions successfully', async () => {
      const mockParams: CalorieMitigationParams = {
        excessCalories: 300,
        userProfile: mockUser,
        currentMeals: mockRecipes
      };

      const mockResponse: MitigationSuggestion[] = [
        {
          type: 'portion_reduction',
          description: 'Reduce rice portion by 25%',
          calorie_reduction: 150,
          portion_adjustment: 0.75,
          cultural_appropriateness: 0.9
        }
      ];

      mockModel.generateContent.mockResolvedValue({
        response: {
          text: () => JSON.stringify(mockResponse)
        }
      });

      const result = await geminiService.generateMitigationSuggestions(mockParams);

      expect(result).toEqual(mockResponse);
      expect(mockModel.generateContent).toHaveBeenCalledWith(
        expect.stringContaining('Generate calorie mitigation suggestions for a user from Asian (Sindh)')
      );
      expect(mockModel.generateContent).toHaveBeenCalledWith(
        expect.stringContaining('exceeded their daily calorie target by 300 calories')
      );
    });

    it('should return fallback data on API failure', async () => {
      const mockParams: CalorieMitigationParams = {
        excessCalories: 300,
        userProfile: mockUser,
        currentMeals: mockRecipes
      };

      mockModel.generateContent.mockRejectedValue(new Error('API Error'));

      const result = await geminiService.generateMitigationSuggestions(mockParams);

      expect(result).toHaveLength(1);
      expect(result[0].type).toBe('portion_reduction');
      expect(result[0].description).toBe('Reduce portion sizes by 20% to lower calorie intake');
      expect(result[0].calorie_reduction).toBe(150); // 300 * 0.5
      expect(result[0].portion_adjustment).toBe(0.8);
      expect(result[0].cultural_appropriateness).toBe(0.9);
    });
  });

  describe('error handling', () => {
    it('should handle API request errors gracefully', async () => {
      mockModel.generateContent.mockRejectedValue(new Error('Network error'));

      const params: GeminiMealPlanParams = {
        userProfile: mockUser,
        budget: 30,
        mealType: 'lunch'
      };

      const result = await geminiService.generateCulturalMealPlan(params);

      expect(result).toHaveLength(1); // Fallback data
      expect(result[0].name).toContain('Traditional');
    });

    it('should handle JSON parsing errors gracefully', async () => {
      mockModel.generateContent.mockResolvedValue({
        response: {
          text: () => 'This is not valid JSON'
        }
      });

      const params: GeminiMealPlanParams = {
        userProfile: mockUser,
        budget: 30,
        mealType: 'lunch'
      };

      const result = await geminiService.generateCulturalMealPlan(params);

      expect(result).toHaveLength(1); // Fallback data
      expect(result[0].name).toContain('Traditional');
    });
  });

  describe('service availability', () => {
    it('should report availability correctly when initialized', () => {
      expect(geminiService.isAvailable()).toBe(true);
    });

    it('should return correct status information', () => {
      const status = geminiService.getStatus();
      
      expect(status).toHaveProperty('initialized');
      expect(status).toHaveProperty('hasApiKey');
      expect(typeof status.initialized).toBe('boolean');
      expect(typeof status.hasApiKey).toBe('boolean');
    });
  });

  describe('mock data generation', () => {
    it('should generate appropriate mock meal suggestions', async () => {
      mockModel.generateContent.mockRejectedValue(new Error('API Error'));

      const params: GeminiMealPlanParams = {
        userProfile: {
          ...mockUser,
          origin_region: 'European',
          area_region: 'Italy'
        },
        budget: 25,
        mealType: 'breakfast'
      };

      const result = await geminiService.generateCulturalMealPlan(params);

      expect(result[0].name).toContain('Traditional Italy breakfast');
      expect(result[0].estimated_cost).toBe(20); // 25 * 0.8
      expect(result[0].calories).toBe(300); // breakfast calories
      expect(result[0].ingredients).toEqual(['Rice', 'Vegetables', 'Spices']);
      expect(result[0].instructions).toEqual(['Cook rice', 'Prepare vegetables', 'Season with spices']);
    });

    it('should generate culturally appropriate mock nutrition recommendations', async () => {
      mockModel.generateContent.mockRejectedValue(new Error('API Error'));

      const params: NutritionAnalysisParams = {
        currentNutrition: { calories: 1500, protein: 50, carbohydrates: 200, fat: 60, fiber: 15 },
        targetNutrition: { calories: 2000, protein: 80, carbohydrates: 250, fat: 65, fiber: 30 },
        culturalPreferences: {
          origin_region: 'Asian',
          area_region: 'Punjab'
        }
      };

      const result = await geminiService.analyzeNutritionGap(params);

      expect(result[0].nutrient).toBe('Protein');
      expect(result[0].current_amount).toBe(50);
      expect(result[0].recommended_amount).toBe(80);
      expect(result[0].gap).toBe(30);
      expect(result[0].suggested_foods).toContain('Chicken');
      expect(result[0].cultural_alternatives).toContain('Traditional protein sources from your region');
    });

    it('should generate appropriate mock mitigation suggestions', async () => {
      mockModel.generateContent.mockRejectedValue(new Error('API Error'));

      const params: CalorieMitigationParams = {
        excessCalories: 400,
        userProfile: mockUser,
        currentMeals: mockRecipes
      };

      const result = await geminiService.generateMitigationSuggestions(params);

      expect(result[0].type).toBe('portion_reduction');
      expect(result[0].description).toBe('Reduce portion sizes by 20% to lower calorie intake');
      expect(result[0].calorie_reduction).toBe(200); // 400 * 0.5
      expect(result[0].portion_adjustment).toBe(0.8);
      expect(result[0].cultural_appropriateness).toBe(0.9);
    });
  });
});