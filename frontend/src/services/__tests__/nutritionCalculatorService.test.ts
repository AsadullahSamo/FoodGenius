import { describe, it, expect, beforeEach, vi } from 'vitest';
import { NutritionCalculatorService } from '../nutritionCalculatorService';
import { User } from '../../types/auth';
import { NutritionInfo, MealPlan } from '../../types/dashboard';

vi.mock('@tensorflow/tfjs', () => ({
  ready: vi.fn().mockResolvedValue(undefined)
}));

describe('NutritionCalculatorService', () => {
  let service: NutritionCalculatorService;
  let mockUser: User;
  let mockNutritionInfo: NutritionInfo;
  let mockMealPlan: MealPlan;

  beforeEach(async () => {
    service = NutritionCalculatorService.getInstance();
    await service.initialize();

    mockUser = {
      id: '1',
      name: 'Test User',
      email: 'test@example.com',
      createdAt: '2024-01-01',
      weight: 70,
      height: 175,
      age: 30,
      gender: 'male',
      daily_calorie_target: 2000
    };

    mockNutritionInfo = {
      calories: 1800,
      protein: 120,
      carbohydrates: 200,
      fat: 60,
      fiber: 25,
      sodium: 2000
    };

    mockMealPlan = {
      id: '1',
      userId: '1',
      planDate: '2024-01-01',
      totalNutrition: mockNutritionInfo,
      dailySustainabilityScore: 85,
      createdAt: '2024-01-01',
      snacks: []
    };
  });

  describe('calculatePersonalizedTargets', () => {
    it('should calculate targets for a male user', () => {
      const targets = service.calculatePersonalizedTargets(mockUser);

      expect(targets.calories).toBe(2000);
      expect(targets.protein).toBeGreaterThan(0);
      expect(targets.carbohydrates).toBeGreaterThan(0);
      expect(targets.fat).toBeGreaterThan(0);
      expect(targets.fiber).toBe(38);
      expect(targets.vitamins).toBeDefined();
      expect(targets.minerals).toBeDefined();
    });

    it('should calculate targets for a female user', () => {
      const femaleUser = { ...mockUser, gender: 'female' as const };
      const targets = service.calculatePersonalizedTargets(femaleUser);

      expect(targets.fiber).toBe(25);
      expect(targets.vitamins.vitamin_a).toBe(700);
      expect(targets.minerals.iron).toBe(18);
    });

    it('should calculate targets for older users', () => {
      const olderUser = { ...mockUser, age: 60 };
      const targets = service.calculatePersonalizedTargets(olderUser);

      expect(targets.vitamins.vitamin_d).toBe(15);
      expect(targets.minerals.calcium).toBe(1000);
    });

    it('should throw error for incomplete user profile', () => {
      const incompleteUser = { ...mockUser, weight: undefined };
      
      expect(() => service.calculatePersonalizedTargets(incompleteUser)).toThrow(
        'User profile incomplete: weight, height, age, and gender are required'
      );
    });

    it('should calculate BMR correctly for male', () => {
      const targets = service.calculatePersonalizedTargets(mockUser);
      expect(targets.calories).toBe(2000);
    });

    it('should calculate macronutrient distribution correctly', () => {
      const userWithoutTarget = { ...mockUser, daily_calorie_target: undefined };
      const targets = service.calculatePersonalizedTargets(userWithoutTarget);

      const expectedCalories = Math.round(1648.75 * 1.55);
      expect(targets.calories).toBe(expectedCalories);

      const expectedProtein = Math.round((expectedCalories * 0.25) / 4);
      expect(targets.protein).toBe(expectedProtein);

      const expectedCarbs = Math.round((expectedCalories * 0.45) / 4);
      expect(targets.carbohydrates).toBe(expectedCarbs);

      const expectedFat = Math.round((expectedCalories * 0.30) / 9);
      expect(targets.fat).toBe(expectedFat);
    });
  });

  describe('analyzeNutritionBalance', () => {
    it('should analyze nutrition balance correctly', () => {
      const targets = service.calculatePersonalizedTargets(mockUser);
      const analysis = service.analyzeNutritionBalance(mockNutritionInfo, targets);

      expect(analysis.current).toEqual(mockNutritionInfo);
      expect(analysis.targets).toEqual(targets);
      expect(analysis.gaps).toBeDefined();
      expect(analysis.recommendations).toBeInstanceOf(Array);
      expect(analysis.overall_score).toBeGreaterThanOrEqual(0);
      expect(analysis.overall_score).toBeLessThanOrEqual(100);
    });

    it('should identify calorie deficit', () => {
      const targets = service.calculatePersonalizedTargets(mockUser);
      const analysis = service.analyzeNutritionBalance(mockNutritionInfo, targets);

      expect(analysis.gaps.calories).toBe(-200);
    });

    it('should provide recommendations for deficiencies', () => {
      const lowNutrition = {
        ...mockNutritionInfo,
        protein: 50,
        fiber: 10
      };
      
      const targets = service.calculatePersonalizedTargets(mockUser);
      const analysis = service.analyzeNutritionBalance(lowNutrition, targets);

      expect(analysis.recommendations.length).toBeGreaterThan(0);
      expect(analysis.recommendations.some(r => r.includes('protein'))).toBe(true);
    });
  });

  describe('performNutritionGapAnalysis', () => {
    it('should perform comprehensive gap analysis', () => {
      const result = service.performNutritionGapAnalysis(mockMealPlan, mockUser);

      expect(result.gaps).toBeInstanceOf(Array);
      expect(result.recommendations).toBeInstanceOf(Array);
      expect(result.overallScore).toBeGreaterThanOrEqual(0);
      expect(result.overallScore).toBeLessThanOrEqual(100);
    });

    it('should categorize gap severity correctly', () => {
      const lowNutritionMealPlan = {
        ...mockMealPlan,
        totalNutrition: {
          ...mockNutritionInfo,
          protein: 20,
          vitamin_c: 5
        }
      };

      const result = service.performNutritionGapAnalysis(lowNutritionMealPlan, mockUser);
      
      const proteinGap = result.gaps.find(g => g.nutrient === 'protein');
      expect(proteinGap?.severity).toBe('high');
    });

    it('should prioritize recommendations by severity', () => {
      const result = service.performNutritionGapAnalysis(mockMealPlan, mockUser);
      
      for (let i = 0; i < result.recommendations.length - 1; i++) {
        const current = result.recommendations[i];
        const next = result.recommendations[i + 1];
        
        const priorityOrder = { high: 3, medium: 2, low: 1 };
        expect(priorityOrder[current.priority]).toBeGreaterThanOrEqual(priorityOrder[next.priority]);
      }
    });
  });

  describe('vitamin and mineral calculations', () => {
    it('should calculate age-appropriate vitamin targets', () => {
      const youngUser = { ...mockUser, age: 25 };
      const olderUser = { ...mockUser, age: 75 };

      const youngTargets = service.calculatePersonalizedTargets(youngUser);
      const olderTargets = service.calculatePersonalizedTargets(olderUser);

      expect(olderTargets.vitamins.vitamin_d).toBeGreaterThan(youngTargets.vitamins.vitamin_d);
    });

    it('should calculate gender-appropriate mineral targets', () => {
      const maleUser = { ...mockUser, gender: 'male' as const };
      const femaleUser = { ...mockUser, gender: 'female' as const, age: 25 };

      const maleTargets = service.calculatePersonalizedTargets(maleUser);
      const femaleTargets = service.calculatePersonalizedTargets(femaleUser);

      expect(femaleTargets.minerals.iron).toBeGreaterThan(maleTargets.minerals.iron);
      expect(maleTargets.minerals.zinc).toBeGreaterThan(femaleTargets.minerals.zinc);
    });

    it('should adjust calcium for postmenopausal women', () => {
      const youngFemale = { ...mockUser, gender: 'female' as const, age: 30 };
      const olderFemale = { ...mockUser, gender: 'female' as const, age: 55 };

      const youngTargets = service.calculatePersonalizedTargets(youngFemale);
      const olderTargets = service.calculatePersonalizedTargets(olderFemale);

      expect(olderTargets.minerals.calcium).toBeGreaterThan(youngTargets.minerals.calcium);
    });
  });

  describe('overall score calculation', () => {
    it('should return 100 for perfect nutrition', () => {
      const targets = service.calculatePersonalizedTargets(mockUser);
      const perfectNutrition = {
        calories: targets.calories,
        protein: targets.protein,
        carbohydrates: targets.carbohydrates,
        fat: targets.fat,
        fiber: targets.fiber,
        ...targets.vitamins,
        ...targets.minerals
      };

      const analysis = service.analyzeNutritionBalance(perfectNutrition, targets);
      expect(analysis.overall_score).toBe(100);
    });

    it('should penalize large nutritional gaps', () => {
      const poorNutrition = {
        calories: 1000,
        protein: 30,
        carbohydrates: 50,
        fat: 20,
        fiber: 5
      };

      const targets = service.calculatePersonalizedTargets(mockUser);
      const analysis = service.analyzeNutritionBalance(poorNutrition, targets);
      
      expect(analysis.overall_score).toBeLessThanOrEqual(50);
    });
  });

  describe('food suggestions', () => {
    it('should provide appropriate food suggestions for nutrients', () => {
      const lowProteinNutrition = {
        ...mockNutritionInfo,
        protein: 30
      };

      const result = service.performNutritionGapAnalysis({
        ...mockMealPlan,
        totalNutrition: lowProteinNutrition
      }, mockUser);

      const proteinRecommendation = result.recommendations.find(r => r.nutrient === 'protein');
      expect(proteinRecommendation?.suggestedFoods).toContain('lean meats');
      expect(proteinRecommendation?.suggestedFoods).toContain('fish');
      expect(proteinRecommendation?.suggestedFoods).toContain('legumes');
    });
  });

  describe('error handling', () => {
    it('should handle missing nutrition data gracefully', () => {
      const incompleteNutrition: NutritionInfo = {
        calories: 1500
      };

      const targets = service.calculatePersonalizedTargets(mockUser);
      const analysis = service.analyzeNutritionBalance(incompleteNutrition, targets);

      expect(analysis.gaps).toBeDefined();
      expect(analysis.overall_score).toBeGreaterThanOrEqual(0);
    });

    it('should handle zero values in nutrition data', () => {
      const zeroNutrition: NutritionInfo = {
        calories: 0,
        protein: 0,
        carbohydrates: 0,
        fat: 0,
        fiber: 0
      };

      const targets = service.calculatePersonalizedTargets(mockUser);
      const analysis = service.analyzeNutritionBalance(zeroNutrition, targets);

      expect(analysis.overall_score).toBeLessThanOrEqual(50);
      expect(analysis.recommendations.length).toBeGreaterThan(0);
    });
  });
});