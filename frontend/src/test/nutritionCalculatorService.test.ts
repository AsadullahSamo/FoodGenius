import { describe, it, expect, beforeEach } from 'vitest';
import { NutritionCalculatorService } from '../services/nutritionCalculatorService';
import { User } from '../types/auth';
import { Recipe } from '../types/dashboard';

describe('NutritionCalculatorService', () => {
  let service: NutritionCalculatorService;
  let mockUser: User;
  let mockRecipes: Recipe[];

  beforeEach(() => {
    service = NutritionCalculatorService.getInstance();
    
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

    mockRecipes = [
      {
        id: '1',
        title: 'Test Recipe 1',
        ingredients: [],
        nutritionInfo: {
          calories: 500,
          protein: 25,
          carbohydrates: 60,
          fat: 15,
          fiber: 8,
          sugar: 10,
          sodium: 400
        },
        sustainabilityScore: 8,
        carbonFootprint: 2.5,
        createdAt: '2024-01-01'
      },
      {
        id: '2',
        title: 'Test Recipe 2',
        ingredients: [],
        nutritionInfo: {
          calories: 300,
          protein: 20,
          carbohydrates: 30,
          fat: 12,
          fiber: 5,
          sugar: 8,
          sodium: 300
        },
        sustainabilityScore: 7,
        carbonFootprint: 1.8,
        createdAt: '2024-01-01'
      }
    ];
  });

  describe('calculatePersonalizedTargets', () => {
    it('should calculate targets for male user', () => {
      const targets = service.calculatePersonalizedTargets(mockUser);
      
      expect(targets.calories).toBe(2000);
      expect(targets.protein).toBeGreaterThan(0);
      expect(targets.carbohydrates).toBeGreaterThan(0);
      expect(targets.fat).toBeGreaterThan(0);
      expect(targets.fiber).toBe(38);
      expect(targets.vitamins).toBeDefined();
      expect(targets.minerals).toBeDefined();
    });

    it('should calculate targets for female user', () => {
      const femaleUser = { ...mockUser, gender: 'female' as const };
      const targets = service.calculatePersonalizedTargets(femaleUser);
      
      expect(targets.fiber).toBe(25);
      expect(targets.vitamins?.vitamin_c).toBe(75);
      expect(targets.minerals?.iron).toBe(18);
    });

    it('should handle missing user data with defaults', () => {
      const incompleteUser: User = {
        id: '1',
        name: 'Test User',
        email: 'test@example.com',
        createdAt: '2024-01-01'
      };
      
      const targets = service.calculatePersonalizedTargets(incompleteUser);
      
      expect(targets.calories).toBeGreaterThan(0);
      expect(targets.protein).toBeGreaterThan(0);
      expect(targets.carbohydrates).toBeGreaterThan(0);
      expect(targets.fat).toBeGreaterThan(0);
    });

    it('should calculate different targets for different ages', () => {
      const youngUser = { ...mockUser, age: 25, daily_calorie_target: undefined };
      const olderUser = { ...mockUser, age: 65, daily_calorie_target: undefined };
      
      const youngTargets = service.calculatePersonalizedTargets(youngUser);
      const olderTargets = service.calculatePersonalizedTargets(olderUser);
      
      expect(youngTargets.calories).not.toBe(olderTargets.calories);
    });
  });

  describe('analyzeNutritionBalance', () => {
    it('should analyze nutrition balance correctly', async () => {
      const targets = service.calculatePersonalizedTargets(mockUser);
      const analysis = await service.analyzeNutritionBalance(mockRecipes, targets);
      
      expect(analysis.current.calories).toBe(800);
      expect(analysis.current.protein).toBe(45);
      expect(analysis.current.carbohydrates).toBe(90);
      expect(analysis.current.fat).toBe(27);
      expect(analysis.current.fiber).toBe(13);
      
      expect(analysis.targets).toEqual(targets);
      expect(analysis.gaps).toBeDefined();
      expect(analysis.recommendations).toBeInstanceOf(Array);
      expect(analysis.overall_score).toBeGreaterThan(0);
      expect(analysis.overall_score).toBeLessThanOrEqual(1);
    });

    it('should calculate nutrition gaps correctly', async () => {
      const targets = service.calculatePersonalizedTargets(mockUser);
      const analysis = await service.analyzeNutritionBalance(mockRecipes, targets);
      
      expect(analysis.gaps.calories).toBe(targets.calories - 800);
      expect(analysis.gaps.protein).toBe(targets.protein - 45);
      expect(analysis.gaps.fiber).toBe(targets.fiber - 13);
    });

    it('should generate appropriate recommendations', async () => {
      const targets = service.calculatePersonalizedTargets(mockUser);
      const analysis = await service.analyzeNutritionBalance(mockRecipes, targets);
      
      expect(analysis.recommendations.length).toBeGreaterThan(0);
      expect(analysis.recommendations.length).toBeLessThanOrEqual(5);
      
      const hasCalorieRecommendation = analysis.recommendations.some(rec => 
        rec.includes('calories') || rec.includes('calorie')
      );
      expect(hasCalorieRecommendation).toBe(true);
    });

    it('should handle empty meal list', async () => {
      const targets = service.calculatePersonalizedTargets(mockUser);
      const analysis = await service.analyzeNutritionBalance([], targets);
      
      expect(analysis.current.calories).toBe(0);
      expect(analysis.gaps.calories).toBe(targets.calories);
      expect(analysis.overall_score).toBeLessThan(0.5);
    });
  });

  describe('predictCalorieImpact', () => {
    it('should predict calorie impact correctly', () => {
      const highCalorieMeal: Recipe = {
        ...mockRecipes[0],
        nutritionInfo: { ...mockRecipes[0].nutritionInfo, calories: 1000 }
      };
      
      const impact = service.predictCalorieImpact(highCalorieMeal, mockUser);
      
      expect(impact.predicted_calories).toBe(1000);
      expect(impact.impact_on_daily_goal).toBe(50);
      expect(impact.recommendation).toContain('calorie-dense');
    });

    it('should provide appropriate recommendations for different calorie levels', () => {
      const lowCalorieMeal: Recipe = {
        ...mockRecipes[0],
        nutritionInfo: { ...mockRecipes[0].nutritionInfo, calories: 200 }
      };
      
      const mediumCalorieMeal: Recipe = {
        ...mockRecipes[0],
        nutritionInfo: { ...mockRecipes[0].nutritionInfo, calories: 600 }
      };
      
      const highCalorieMeal: Recipe = {
        ...mockRecipes[0],
        nutritionInfo: { ...mockRecipes[0].nutritionInfo, calories: 1000 }
      };
      
      const lowImpact = service.predictCalorieImpact(lowCalorieMeal, mockUser);
      const mediumImpact = service.predictCalorieImpact(mediumCalorieMeal, mockUser);
      const highImpact = service.predictCalorieImpact(highCalorieMeal, mockUser);
      
      expect(lowImpact.recommendation).toContain('fits well');
      expect(mediumImpact.recommendation).toContain('good portion');
      expect(highImpact.recommendation).toContain('calorie-dense');
    });

    it('should handle meals with missing calorie data', () => {
      const mealWithoutCalories: Recipe = {
        ...mockRecipes[0],
        nutritionInfo: { ...mockRecipes[0].nutritionInfo, calories: undefined }
      };
      
      const impact = service.predictCalorieImpact(mealWithoutCalories, mockUser);
      
      expect(impact.predicted_calories).toBe(0);
      expect(impact.impact_on_daily_goal).toBe(0);
    });
  });

  describe('nutrition score calculation', () => {
    it('should give high scores for balanced nutrition', async () => {
      const balancedMeals: Recipe[] = [
        {
          id: '1',
          title: 'Balanced Meal',
          ingredients: [],
          nutritionInfo: {
            calories: 2000,
            protein: 75,
            carbohydrates: 275,
            fat: 67,
            fiber: 38
          },
          sustainabilityScore: 8,
          carbonFootprint: 2.5,
          createdAt: '2024-01-01'
        }
      ];
      
      const targets = service.calculatePersonalizedTargets(mockUser);
      const analysis = await service.analyzeNutritionBalance(balancedMeals, targets);
      
      expect(analysis.overall_score).toBeGreaterThan(0.8);
    });

    it('should give low scores for imbalanced nutrition', async () => {
      const imbalancedMeals: Recipe[] = [
        {
          id: '1',
          title: 'Imbalanced Meal',
          ingredients: [],
          nutritionInfo: {
            calories: 500,
            protein: 10,
            carbohydrates: 20,
            fat: 5,
            fiber: 2
          },
          sustainabilityScore: 8,
          carbonFootprint: 2.5,
          createdAt: '2024-01-01'
        }
      ];
      
      const targets = service.calculatePersonalizedTargets(mockUser);
      const analysis = await service.analyzeNutritionBalance(imbalancedMeals, targets);
      
      expect(analysis.overall_score).toBeLessThan(0.6);
    });
  });

  describe('BMR and TDEE calculations', () => {
    it('should calculate different BMR for different genders', () => {
      const maleUser = { ...mockUser, gender: 'male' as const, daily_calorie_target: undefined };
      const femaleUser = { ...mockUser, gender: 'female' as const, daily_calorie_target: undefined };
      
      const maleTargets = service.calculatePersonalizedTargets(maleUser);
      const femaleTargets = service.calculatePersonalizedTargets(femaleUser);
      
      expect(maleTargets.calories).not.toBe(femaleTargets.calories);
    });

    it('should handle non-binary gender appropriately', () => {
      const nonBinaryUser = { ...mockUser, gender: 'other' as const };
      const targets = service.calculatePersonalizedTargets(nonBinaryUser);
      
      expect(targets.calories).toBeGreaterThan(0);
      expect(targets.fiber).toBeGreaterThan(0);
    });
  });

  describe('vitamin and mineral targets', () => {
    it('should set appropriate vitamin targets', () => {
      const targets = service.calculatePersonalizedTargets(mockUser);
      
      expect(targets.vitamins?.vitamin_c).toBe(90);
      expect(targets.vitamins?.vitamin_d).toBe(15);
      expect(targets.vitamins?.vitamin_b12).toBe(2.4);
      expect(targets.vitamins?.vitamin_a).toBe(900);
    });

    it('should set appropriate mineral targets', () => {
      const targets = service.calculatePersonalizedTargets(mockUser);
      
      expect(targets.minerals?.calcium).toBe(1000);
      expect(targets.minerals?.iron).toBe(8);
      expect(targets.minerals?.magnesium).toBe(400);
      expect(targets.minerals?.potassium).toBe(3500);
      expect(targets.minerals?.zinc).toBe(11);
    });

    it('should adjust targets for older adults', () => {
      const olderUser = { ...mockUser, age: 75 };
      const targets = service.calculatePersonalizedTargets(olderUser);
      
      expect(targets.vitamins?.vitamin_d).toBe(20);
      expect(targets.minerals?.calcium).toBe(1200);
      expect(targets.fiber).toBe(30);
    });
  });
});