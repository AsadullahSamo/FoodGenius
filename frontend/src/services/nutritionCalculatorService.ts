import * as tf from '@tensorflow/tfjs';
import { User } from '../types/auth';
import { Recipe, NutritionInfo, NutritionTargets, NutritionAnalysis } from '../types/dashboard';

export class NutritionCalculatorService {
  private static instance: NutritionCalculatorService;

  private constructor() {
    this.initializeTensorFlow();
  }

  public static getInstance(): NutritionCalculatorService {
    if (!NutritionCalculatorService.instance) {
      NutritionCalculatorService.instance = new NutritionCalculatorService();
    }
    return NutritionCalculatorService.instance;
  }

  private async initializeTensorFlow(): Promise<void> {
    try {
      await tf.ready();
    } catch (error) {
      console.error('Failed to initialize TensorFlow.js:', error);
    }
  }

  public calculatePersonalizedTargets(userProfile: User): NutritionTargets {
    const { weight = 70, height = 170, age = 30, gender = 'other' } = userProfile;
    
    const bmr = this.calculateBMR(weight, height, age, gender);
    const tdee = this.calculateTDEE(bmr);
    
    const calorieTarget = userProfile.daily_calorie_target ?? Math.round(tdee);
    
    return {
      calories: calorieTarget,
      protein: Math.round((calorieTarget * 0.15) / 4),
      carbohydrates: Math.round((calorieTarget * 0.55) / 4),
      fat: Math.round((calorieTarget * 0.30) / 9),
      fiber: this.calculateFiberTarget(age, gender),
      vitamins: this.calculateVitaminTargets(age, gender),
      minerals: this.calculateMineralTargets(age, gender, weight)
    };
  }

  public analyzeNutritionBalance(meals: Recipe[], targets: NutritionTargets): NutritionAnalysis {
    const current = this.aggregateNutrition(meals);
    const gaps = this.calculateNutritionGaps(current, targets);
    const recommendations = this.generateRecommendations(gaps, targets);
    const overallScore = this.calculateOverallScore(current, targets);

    return {
      current,
      targets,
      gaps,
      recommendations,
      overall_score: overallScore
    };
  }

  private calculateBMR(weight: number, height: number, age: number, gender: string): number {
    if (gender === 'male') {
      return 88.362 + (13.397 * weight) + (4.799 * height) - (5.677 * age);
    } else if (gender === 'female') {
      return 447.593 + (9.247 * weight) + (3.098 * height) - (4.330 * age);
    } else {
      const maleBMR = 88.362 + (13.397 * weight) + (4.799 * height) - (5.677 * age);
      const femaleBMR = 447.593 + (9.247 * weight) + (3.098 * height) - (4.330 * age);
      return (maleBMR + femaleBMR) / 2;
    }
  }

  private calculateTDEE(bmr: number, activityLevel: number = 1.4): number {
    return bmr * activityLevel;
  }

  private calculateFiberTarget(age: number, gender: string): number {
    if (age < 50) {
      return gender === 'male' ? 38 : 25;
    } else {
      return gender === 'male' ? 30 : 21;
    }
  }

  private calculateVitaminTargets(age: number, gender: string): Record<string, number> {
    return {
      vitamin_c: gender === 'male' ? 90 : 75,
      vitamin_d: age < 70 ? 15 : 20,
      vitamin_b12: 2.4,
      folate: gender === 'female' && age < 50 ? 400 : 400,
      vitamin_a: gender === 'male' ? 900 : 700
    };
  }

  private calculateMineralTargets(age: number, gender: string, _weight: number): Record<string, number> {
    return {
      calcium: age < 50 ? 1000 : 1200,
      iron: gender === 'female' && age < 50 ? 18 : 8,
      magnesium: gender === 'male' ? 400 : 310,
      potassium: 3500,
      zinc: gender === 'male' ? 11 : 8
    };
  }

  private aggregateNutrition(meals: Recipe[]): NutritionInfo {
    const aggregated: NutritionInfo = {
      calories: 0,
      protein: 0,
      carbohydrates: 0,
      fat: 0,
      fiber: 0,
      sugar: 0,
      sodium: 0
    };

    meals.forEach(meal => {
      const nutrition = meal.nutritionInfo;
      aggregated.calories = (aggregated.calories || 0) + (nutrition.calories || 0);
      aggregated.protein = (aggregated.protein || 0) + (nutrition.protein || 0);
      aggregated.carbohydrates = (aggregated.carbohydrates || 0) + (nutrition.carbohydrates || 0);
      aggregated.fat = (aggregated.fat || 0) + (nutrition.fat || 0);
      aggregated.fiber = (aggregated.fiber || 0) + (nutrition.fiber || 0);
      aggregated.sugar = (aggregated.sugar || 0) + (nutrition.sugar || 0);
      aggregated.sodium = (aggregated.sodium || 0) + (nutrition.sodium || 0);
    });

    return aggregated;
  }

  private calculateNutritionGaps(current: NutritionInfo, targets: NutritionTargets): Record<string, number> {
    const gaps: Record<string, number> = {};
    
    gaps.calories = (targets.calories || 0) - (current.calories || 0);
    gaps.protein = (targets.protein || 0) - (current.protein || 0);
    gaps.carbohydrates = (targets.carbohydrates || 0) - (current.carbohydrates || 0);
    gaps.fat = (targets.fat || 0) - (current.fat || 0);
    gaps.fiber = (targets.fiber || 0) - (current.fiber || 0);

    if (targets.vitamins) {
      Object.entries(targets.vitamins).forEach(([vitamin, target]) => {
        gaps[`vitamin_${vitamin}`] = target - (current[`vitamin_${vitamin}`] || 0);
      });
    }

    if (targets.minerals) {
      Object.entries(targets.minerals).forEach(([mineral, target]) => {
        gaps[`mineral_${mineral}`] = target - (current[`mineral_${mineral}`] || 0);
      });
    }

    return gaps;
  }

  private generateRecommendations(gaps: Record<string, number>, _targets: NutritionTargets): string[] {
    const recommendations: string[] = [];
    
    if (gaps.calories > 200) {
      recommendations.push(`Add ${Math.round(gaps.calories)} more calories to meet your daily energy needs`);
    } else if (gaps.calories < -200) {
      recommendations.push(`Reduce calories by ${Math.round(Math.abs(gaps.calories))} to stay within your target`);
    }

    if (gaps.protein > 10) {
      recommendations.push(`Increase protein intake by ${Math.round(gaps.protein)}g with lean meats, legumes, or dairy`);
    }

    if (gaps.fiber > 5) {
      recommendations.push(`Add ${Math.round(gaps.fiber)}g more fiber with whole grains, fruits, and vegetables`);
    }

    if (gaps.fat < -20) {
      recommendations.push(`Consider reducing fat intake by ${Math.round(Math.abs(gaps.fat))}g for better balance`);
    }

    Object.entries(gaps).forEach(([nutrient, gap]) => {
      if (nutrient.startsWith('vitamin_') && gap > 0) {
        const vitaminName = nutrient.replace('vitamin_', '').replace('_', ' ');
        recommendations.push(`Increase ${vitaminName} intake through fortified foods or supplements`);
      }
      if (nutrient.startsWith('mineral_') && gap > 0) {
        const mineralName = nutrient.replace('mineral_', '');
        recommendations.push(`Consider adding ${mineralName}-rich foods to your diet`);
      }
    });

    return recommendations.slice(0, 5);
  }

  private calculateOverallScore(current: NutritionInfo, targets: NutritionTargets): number {
    const scores: number[] = [];
    
    const calorieScore = this.calculateNutrientScore(current.calories || 0, targets.calories || 2000);
    const proteinScore = this.calculateNutrientScore(current.protein || 0, targets.protein || 50);
    const carbScore = this.calculateNutrientScore(current.carbohydrates || 0, targets.carbohydrates || 250);
    const fatScore = this.calculateNutrientScore(current.fat || 0, targets.fat || 65);
    const fiberScore = this.calculateNutrientScore(current.fiber || 0, targets.fiber || 25);

    scores.push(calorieScore, proteinScore, carbScore, fatScore, fiberScore);

    const averageScore = scores.reduce((sum, score) => sum + score, 0) / scores.length;
    return Math.round(averageScore * 100) / 100;
  }

  private calculateNutrientScore(current: number, target: number): number {
    if (target === 0) return 1;
    
    const ratio = current / target;
    
    if (ratio >= 0.8 && ratio <= 1.2) {
      return 1;
    } else if (ratio >= 0.6 && ratio <= 1.4) {
      return 0.8;
    } else if (ratio >= 0.4 && ratio <= 1.6) {
      return 0.6;
    } else if (ratio >= 0.2 && ratio <= 1.8) {
      return 0.4;
    } else {
      return 0.2;
    }
  }

  public predictCalorieImpact(meal: Recipe, userProfile: User): { predicted_calories: number; impact_on_daily_goal: number; recommendation: string } {
    const mealCalories = meal.nutritionInfo.calories || 0;
    const targets = this.calculatePersonalizedTargets(userProfile);
    const impact = (mealCalories / targets.calories) * 100;
    
    let recommendation = '';
    if (impact > 40) {
      recommendation = 'This meal is quite calorie-dense. Consider reducing portion size or pairing with lighter meals.';
    } else if (impact > 25) {
      recommendation = 'This meal provides a good portion of your daily calories. Balance with lighter options.';
    } else {
      recommendation = 'This meal fits well within your daily calorie goals.';
    }

    return {
      predicted_calories: mealCalories,
      impact_on_daily_goal: Math.round(impact * 100) / 100,
      recommendation
    };
  }
}

export const nutritionCalculatorService = NutritionCalculatorService.getInstance();