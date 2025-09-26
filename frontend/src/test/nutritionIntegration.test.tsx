import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import NutritionAnalysisCard from '../components/Dashboard/NutritionAnalysisCard';
import CalorieImpactIndicator from '../components/Dashboard/CalorieImpactIndicator';
import { nutritionCalculatorService } from '../services/nutritionCalculatorService';
import type { User } from '../types/auth';
import type { Recipe } from '../types/dashboard';

describe('Nutrition Integration', () => {
  const mockUser: User = {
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

  const mockRecipe: Recipe = {
    id: '1',
    title: 'Test Recipe',
    ingredients: [],
    nutritionInfo: {
      calories: 500,
      protein: 25,
      carbohydrates: 60,
      fat: 15,
      fiber: 8
    },
    sustainabilityScore: 8,
    carbonFootprint: 2.5,
    createdAt: '2024-01-01'
  };

  describe('NutritionAnalysisCard', () => {
    it('should render loading state', () => {
      render(
        <NutritionAnalysisCard
          analysis={null}
          recipes={[]}
          user={mockUser}
          loading={true}
        />
      );

      expect(screen.getByText('Analyzing Nutrition...')).toBeInTheDocument();
      expect(screen.getByText('Calculating personalized recommendations')).toBeInTheDocument();
    });

    it('should render empty state when no recipes selected', () => {
      render(
        <NutritionAnalysisCard
          analysis={null}
          recipes={[]}
          user={mockUser}
          loading={false}
        />
      );

      expect(screen.getByText('Nutrition Analysis')).toBeInTheDocument();
      expect(screen.getByText('Select meals to see nutrition insights')).toBeInTheDocument();
    });

    it('should render nutrition analysis with data', async () => {
      const targets = nutritionCalculatorService.calculatePersonalizedTargets(mockUser);
      const analysis = await nutritionCalculatorService.analyzeNutritionBalance([mockRecipe], targets);

      render(
        <NutritionAnalysisCard
          analysis={analysis}
          recipes={[mockRecipe]}
          user={mockUser}
          loading={false}
        />
      );

      expect(screen.getByText('Nutrition Analysis')).toBeInTheDocument();
      expect(screen.getByText('Based on your personal profile')).toBeInTheDocument();
      expect(screen.getByText('Daily Progress')).toBeInTheDocument();
      expect(screen.getByText('Calories')).toBeInTheDocument();
      expect(screen.getByText('Protein')).toBeInTheDocument();
      expect(screen.getByText('Carbohydrates')).toBeInTheDocument();
      expect(screen.getByText('Fat')).toBeInTheDocument();
      expect(screen.getByText('Fiber')).toBeInTheDocument();
    });

    it('should show recommendations when available', async () => {
      const targets = nutritionCalculatorService.calculatePersonalizedTargets(mockUser);
      const analysis = await nutritionCalculatorService.analyzeNutritionBalance([mockRecipe], targets);

      render(
        <NutritionAnalysisCard
          analysis={analysis}
          recipes={[mockRecipe]}
          user={mockUser}
          loading={false}
        />
      );

      if (analysis.recommendations.length > 0) {
        expect(screen.getByText('Recommendations')).toBeInTheDocument();
      }
    });
  });

  describe('CalorieImpactIndicator', () => {
    const mockPredictCalorieImpact = (recipe: Recipe, user: User) => {
      return nutritionCalculatorService.predictCalorieImpact(recipe, user);
    };

    it('should render calorie information without user', () => {
      render(
        <CalorieImpactIndicator
          recipe={mockRecipe}
          user={null}
          predictCalorieImpact={mockPredictCalorieImpact}
        />
      );

      expect(screen.getByText('500 cal')).toBeInTheDocument();
    });

    it('should render calorie impact with user', () => {
      render(
        <CalorieImpactIndicator
          recipe={mockRecipe}
          user={mockUser}
          predictCalorieImpact={mockPredictCalorieImpact}
        />
      );

      expect(screen.getByText('500 cal')).toBeInTheDocument();
      expect(screen.getByText(/25\.0%/)).toBeInTheDocument();
      expect(screen.getByText(/Low/)).toBeInTheDocument();
    });

    it('should show high impact for high calorie meals', () => {
      const highCalorieRecipe = {
        ...mockRecipe,
        nutritionInfo: { ...mockRecipe.nutritionInfo, calories: 1000 }
      };

      render(
        <CalorieImpactIndicator
          recipe={highCalorieRecipe}
          user={mockUser}
          predictCalorieImpact={mockPredictCalorieImpact}
        />
      );

      expect(screen.getByText('1000 cal')).toBeInTheDocument();
      expect(screen.getByText(/50\.0%/)).toBeInTheDocument();
      expect(screen.getByText(/High/)).toBeInTheDocument();
    });

    it('should show low impact for low calorie meals', () => {
      const lowCalorieRecipe = {
        ...mockRecipe,
        nutritionInfo: { ...mockRecipe.nutritionInfo, calories: 200 }
      };

      render(
        <CalorieImpactIndicator
          recipe={lowCalorieRecipe}
          user={mockUser}
          predictCalorieImpact={mockPredictCalorieImpact}
        />
      );

      expect(screen.getByText('200 cal')).toBeInTheDocument();
      expect(screen.getByText(/10\.0%/)).toBeInTheDocument();
      expect(screen.getByText(/Low/)).toBeInTheDocument();
    });
  });

  describe('Service Integration', () => {
    it('should calculate personalized targets correctly', () => {
      const targets = nutritionCalculatorService.calculatePersonalizedTargets(mockUser);
      
      expect(targets.calories).toBe(2000);
      expect(targets.protein).toBeGreaterThan(0);
      expect(targets.carbohydrates).toBeGreaterThan(0);
      expect(targets.fat).toBeGreaterThan(0);
      expect(targets.fiber).toBe(38);
    });

    it('should analyze nutrition balance correctly', async () => {
      const targets = nutritionCalculatorService.calculatePersonalizedTargets(mockUser);
      const analysis = await nutritionCalculatorService.analyzeNutritionBalance([mockRecipe], targets);
      
      expect(analysis.current.calories).toBe(500);
      expect(analysis.current.protein).toBe(25);
      expect(analysis.targets).toEqual(targets);
      expect(analysis.overall_score).toBeGreaterThan(0);
      expect(analysis.overall_score).toBeLessThanOrEqual(1);
    });

    it('should predict calorie impact correctly', () => {
      const impact = nutritionCalculatorService.predictCalorieImpact(mockRecipe, mockUser);
      
      expect(impact.predicted_calories).toBe(500);
      expect(impact.impact_on_daily_goal).toBe(25);
      expect(impact.recommendation).toContain('fits well');
    });
  });
});