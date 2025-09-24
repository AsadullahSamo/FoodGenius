import * as tf from '@tensorflow/tfjs';
import { User } from '../types/auth';
import { NutritionInfo, NutritionTargets, NutritionAnalysis, MealPlan } from '../types/dashboard';

export interface PersonalizedNutritionTargets extends NutritionTargets {
  vitamins: Record<string, number>;
  minerals: Record<string, number>;
}

export interface NutritionGap {
  nutrient: string;
  current: number;
  target: number;
  gap: number;
  percentage: number;
  severity: 'low' | 'medium' | 'high';
}

export interface NutritionRecommendation {
  type: 'increase' | 'decrease' | 'maintain';
  nutrient: string;
  message: string;
  suggestedFoods: string[];
  priority: 'low' | 'medium' | 'high';
}

export class NutritionCalculatorService {
  private static instance: NutritionCalculatorService;
  private isInitialized = false;

  private constructor() {}

  public static getInstance(): NutritionCalculatorService {
    if (!NutritionCalculatorService.instance) {
      NutritionCalculatorService.instance = new NutritionCalculatorService();
    }
    return NutritionCalculatorService.instance;
  }

  public async initialize(): Promise<void> {
    if (this.isInitialized) return;
    
    try {
      await tf.ready();
      this.isInitialized = true;
    } catch (error) {
      console.error('Failed to initialize TensorFlow.js:', error);
      throw new Error('Failed to initialize nutrition calculator');
    }
  }

  public calculatePersonalizedTargets(user: User): PersonalizedNutritionTargets {
    if (!user.weight || !user.height || !user.age || !user.gender) {
      throw new Error('User profile incomplete: weight, height, age, and gender are required');
    }

    const bmr = this.calculateBMR(user.weight, user.height, user.age, user.gender);
    const totalCalories = Math.round(bmr * 1.55);

    const protein = Math.round((totalCalories * 0.25) / 4);
    const carbohydrates = Math.round((totalCalories * 0.45) / 4);
    const fat = Math.round((totalCalories * 0.30) / 9);
    const fiber = Math.round(user.age < 50 ? (user.gender === 'male' ? 38 : 25) : (user.gender === 'male' ? 30 : 21));

    return {
      calories: user.daily_calorie_target || totalCalories,
      protein,
      carbohydrates,
      fat,
      fiber,
      vitamins: this.calculateVitaminTargets(user),
      minerals: this.calculateMineralTargets(user)
    };
  }

  public analyzeNutritionBalance(
    currentNutrition: NutritionInfo,
    targets: PersonalizedNutritionTargets
  ): NutritionAnalysis {
    const gaps = this.calculateNutritionGaps(currentNutrition, targets);
    const recommendations = this.generateRecommendations(gaps);

    return {
      current: currentNutrition,
      targets,
      gaps: this.formatGapsForResponse(gaps),
      recommendations: recommendations.map(r => r.message),
      overall_score: this.calculateOverallScore(gaps)
    };
  }

  public performNutritionGapAnalysis(
    mealPlan: MealPlan,
    user: User
  ): {
    gaps: NutritionGap[];
    recommendations: NutritionRecommendation[];
    overallScore: number;
  } {
    const targets = this.calculatePersonalizedTargets(user);
    const gaps = this.calculateNutritionGaps(mealPlan.totalNutrition, targets);
    const recommendations = this.generateRecommendations(gaps);

    return {
      gaps,
      recommendations,
      overallScore: this.calculateOverallScore(gaps)
    };
  }

  private calculateBMR(weight: number, height: number, age: number, gender: string): number {
    const baseBMR = 10 * weight + 6.25 * height - 5 * age;
    return gender === 'male' ? baseBMR + 5 : baseBMR - 161;
  }

  private calculateVitaminTargets(user: User): Record<string, number> {
    const isMale = user.gender === 'male';
    const age = user.age!;

    return {
      vitamin_a: isMale ? 900 : 700,
      vitamin_c: isMale ? 90 : 75,
      vitamin_d: age > 70 ? 20 : 15,
      vitamin_e: 15,
      vitamin_k: isMale ? 120 : 90,
      thiamin: isMale ? 1.2 : 1.1,
      riboflavin: isMale ? 1.3 : 1.1,
      niacin: isMale ? 16 : 14,
      vitamin_b6: age > 50 ? (isMale ? 1.7 : 1.5) : 1.3,
      folate: 400,
      vitamin_b12: 2.4
    };
  }

  private calculateMineralTargets(user: User): Record<string, number> {
    const isMale = user.gender === 'male';
    const age = user.age!;

    return {
      calcium: age > 50 ? (isMale ? 1000 : 1200) : 1000,
      iron: isMale ? 8 : (age > 50 ? 8 : 18),
      magnesium: isMale ? (age > 30 ? 420 : 400) : (age > 30 ? 320 : 310),
      phosphorus: 700,
      potassium: 3500,
      sodium: 2300,
      zinc: isMale ? 11 : 8,
      copper: 0.9,
      manganese: isMale ? 2.3 : 1.8,
      selenium: 55
    };
  }

  private calculateNutritionGaps(
    current: NutritionInfo,
    targets: PersonalizedNutritionTargets
  ): NutritionGap[] {
    const gaps: NutritionGap[] = [];

    const addGap = (nutrient: string, currentValue: number, targetValue: number) => {
      const gap = currentValue - targetValue;
      const percentage = (gap / targetValue) * 100;
      gaps.push({
        nutrient,
        current: currentValue,
        target: targetValue,
        gap,
        percentage,
        severity: this.calculateSeverity(Math.abs(percentage))
      });
    };

    ['calories', 'protein', 'carbohydrates', 'fat', 'fiber'].forEach(nutrient => {
      const currentValue = current[nutrient] || 0;
      const targetValue = targets[nutrient as keyof NutritionTargets];
      if (typeof targetValue === 'number') {
        addGap(nutrient, currentValue, targetValue);
      }
    });

    [...Object.keys(targets.vitamins), ...Object.keys(targets.minerals)].forEach(nutrient => {
      const currentValue = current[nutrient] || 0;
      const targetValue = targets.vitamins[nutrient] || targets.minerals[nutrient];
      if (typeof targetValue === 'number') {
        addGap(nutrient, currentValue, targetValue);
      }
    });

    return gaps;
  }

  private calculateSeverity(percentageGap: number): 'low' | 'medium' | 'high' {
    if (percentageGap < 10) return 'low';
    if (percentageGap < 25) return 'medium';
    return 'high';
  }

  private generateRecommendations(gaps: NutritionGap[]): NutritionRecommendation[] {
    const recommendations: NutritionRecommendation[] = gaps
      .filter(gap => gap.severity !== 'low')
      .map(gap => {
        const isDeficient = gap.gap < 0;
        const message = isDeficient 
          ? `Increase ${gap.nutrient} intake by ${Math.abs(gap.gap).toFixed(1)} units`
          : `Reduce ${gap.nutrient} intake by ${gap.gap.toFixed(1)} units`;

        return {
          type: isDeficient ? ('increase' as const) : ('decrease' as const),
          nutrient: gap.nutrient,
          message,
          suggestedFoods: isDeficient ? this.getSuggestedFoodsForNutrient(gap.nutrient) : [],
          priority: gap.severity === 'high' ? ('high' as const) : ('medium' as const)
        };
      });

    return recommendations.sort((a, b) => {
      const priorityOrder: Record<'high' | 'medium' | 'low', number> = { high: 3, medium: 2, low: 1 };
      return priorityOrder[b.priority] - priorityOrder[a.priority];
    });
  }

  private getSuggestedFoodsForNutrient(nutrient: string): string[] {
    const foodSuggestions: Record<string, string[]> = {
      protein: ['lean meats', 'fish', 'eggs', 'legumes', 'nuts', 'dairy'],
      fiber: ['whole grains', 'fruits', 'vegetables', 'legumes', 'nuts'],
      calcium: ['dairy products', 'leafy greens', 'fortified foods', 'sardines'],
      iron: ['red meat', 'spinach', 'lentils', 'fortified cereals', 'tofu'],
      vitamin_c: ['citrus fruits', 'berries', 'bell peppers', 'broccoli'],
      vitamin_d: ['fatty fish', 'fortified milk', 'egg yolks', 'mushrooms'],
      potassium: ['bananas', 'potatoes', 'spinach', 'beans', 'yogurt'],
      magnesium: ['nuts', 'seeds', 'whole grains', 'leafy greens', 'dark chocolate']
    };

    return foodSuggestions[nutrient] || ['consult a nutritionist for specific recommendations'];
  }

  private calculateOverallScore(gaps: NutritionGap[]): number {
    if (gaps.length === 0) return 100;

    const totalScore = gaps.reduce((sum, gap) => {
      const penalty = Math.min(Math.abs(gap.percentage), 50);
      return sum + (100 - penalty);
    }, 0);

    return Math.round(totalScore / gaps.length);
  }

  private formatGapsForResponse(gaps: NutritionGap[]): Record<string, number> {
    return gaps.reduce((acc, gap) => {
      acc[gap.nutrient] = gap.gap;
      return acc;
    }, {} as Record<string, number>);
  }
}

export const nutritionCalculatorService = NutritionCalculatorService.getInstance();