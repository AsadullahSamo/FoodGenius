import { User } from '../types/auth';
import { Recipe, NutritionInfo, NutritionTargets, NutritionAnalysis } from '../types/dashboard';
import { aiService } from './aiService';
import type { NutritionAnalysisParams } from '../types/ai';

interface NutritionPattern {
  condition: (gaps: Record<string, number>, user: User) => boolean;
  recommendations: string[];
  priority: number;
}

export class NutritionCalculatorService {
  private static instance: NutritionCalculatorService;
  private nutritionPatterns: NutritionPattern[];

  private constructor() {
    this.nutritionPatterns = this.initializeNutritionPatterns();
  }

  public static getInstance(): NutritionCalculatorService {
    if (!NutritionCalculatorService.instance) {
      NutritionCalculatorService.instance = new NutritionCalculatorService();
    }
    return NutritionCalculatorService.instance;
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

  public async analyzeNutritionBalance(meals: Recipe[], targets: NutritionTargets, user?: User): Promise<NutritionAnalysis> {
    const current = this.aggregateNutrition(meals);
    const gaps = this.calculateNutritionGaps(current, targets);
    const recommendations = await this.generateRecommendations(gaps, targets, user || {} as User, current);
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

  private initializeNutritionPatterns(): NutritionPattern[] {
    return [
      {
        condition: (gaps) => gaps.calories > 300,
        recommendations: [
          'Add protein-rich snacks like Greek yogurt with nuts',
          'Include healthy fats: avocado, olive oil, or nuts',
          'Consider a smoothie with banana, oats, and protein powder'
        ],
        priority: 1
      },
      {
        condition: (gaps) => gaps.calories < -300,
        recommendations: [
          'Focus on nutrient-dense, lower-calorie foods',
          'Replace high-calorie snacks with fruits or vegetables',
          'Consider smaller portions while maintaining nutrition'
        ],
        priority: 1
      },
      {
        condition: (gaps) => gaps.protein > 20,
        recommendations: [
          'Add lean proteins: chicken, fish, or tofu',
          'Include protein snacks: eggs or cottage cheese',
          'Try plant proteins: lentils, chickpeas, quinoa'
        ],
        priority: 2
      },
      {
        condition: (gaps) => gaps.fiber > 10,
        recommendations: [
          'Increase whole grains: oats, brown rice, whole wheat',
          'Add fruits and vegetables with edible skins',
          'Include legumes: beans and lentils',
          'Snack on fiber-rich foods: apples, pears, berries'
        ],
        priority: 2
      },
      {
        condition: (gaps, user) => gaps.calories > 0 && Array.isArray(user.health_conditions) && user.health_conditions.includes('weight_loss'),
        recommendations: [
          'Focus on protein and fiber for satiety',
          'Add low-calorie vegetables for volume',
          'Consider smaller, frequent meals'
        ],
        priority: 3
      },
      {
        condition: (_gaps, user) => Array.isArray(user.dietary_preferences) && user.dietary_preferences.includes('vegetarian'),
        recommendations: [
          'Ensure adequate B12, iron, and zinc through fortified foods or supplements',
          'Combine grains and legumes for complete protein profiles',
          'Include variety in plant proteins: quinoa, hemp seeds, and nutritional yeast'
        ],
        priority: 3
      },
      {
        condition: (_gaps, user) => Boolean(user.age && user.age > 50),
        recommendations: [
          'Focus on calcium and vitamin D for bone health',
          'Include omega-3 fatty acids from fish or flax seeds for heart health',
          'Prioritize antioxidant-rich foods like berries and dark leafy greens'
        ],
        priority: 4
      },
      {
        condition: (_gaps, user) => Array.isArray(user.health_conditions) && user.health_conditions.includes('diabetes'),
        recommendations: [
          'Focus on complex carbohydrates with low glycemic index',
          'Include fiber-rich foods to help stabilize blood sugar',
          'Balance meals with protein and healthy fats to slow glucose absorption'
        ],
        priority: 2
      },
      {
        condition: (gaps) => Math.abs(gaps.calories) < 100 && gaps.protein < 5,
        recommendations: [
          'Great job! Your nutrition is well-balanced today',
          'Consider maintaining this eating pattern for optimal health',
          'Small tweaks: add colorful vegetables for extra antioxidants'
        ],
        priority: 5
      }
    ];
  }

  private async generateRecommendations(gaps: Record<string, number>, targets: NutritionTargets, user: User, currentNutrition: NutritionInfo): Promise<string[]> {
    if (aiService.isAvailable()) {
      try {
        const aiParams: NutritionAnalysisParams = {
          currentNutrition,
          targetNutrition: targets,
          culturalPreferences: {
            origin_region: user.origin_region || 'General',
            area_region: user.area_region || 'General',
            budget_max: user.daily_calorie_target ? Math.round(user.daily_calorie_target * 0.1) : 50,
            dietary_restrictions: user.dietary_preferences,
            health_conditions: user.health_conditions
          }
        };
        
        const aiRecommendations = await aiService.analyzeNutritionGap(aiParams);
        const recommendations = aiRecommendations.map(rec => {
          const gapDescription = rec.gap > 0 ? `Need ${rec.gap.toFixed(1)}g more` : 'On track';
          const foods = rec.cultural_alternatives.length > 0 ? rec.cultural_alternatives : rec.suggested_foods;
          return `${rec.nutrient}: ${gapDescription}. Try: ${foods.slice(0, 2).join(', ')}`;
        });
        
        return recommendations.slice(0, 8);
      } catch (error) {
        console.error('AI nutrition analysis failed, using fallback recommendations:', error);
      }
    }
    
    return this.getFallbackRecommendations(gaps, user);
  }
  
  private getFallbackRecommendations(gaps: Record<string, number>, user: User): string[] {
    const recommendations: string[] = [];
    
    const applicablePatterns = this.nutritionPatterns
      .filter(pattern => pattern.condition(gaps, user))
      .sort((a, b) => a.priority - b.priority);
    
    applicablePatterns.forEach(pattern => {
      recommendations.push(...pattern.recommendations);
    });
    
    if (gaps.carbohydrates > 50) {
      recommendations.push('Add complex carbs: sweet potatoes, oats, quinoa');
    }
    
    if (gaps.fat > 15) {
      recommendations.push('Include healthy fats: nuts, seeds, olive oil');
    }
    
    if (user.origin_region) {
      const culturalRecs = this.getCulturalNutritionRecommendations(user.origin_region, gaps);
      recommendations.push(...culturalRecs);
    }
    
    return [...new Set(recommendations)].slice(0, 8);
  }
  
  private getCulturalNutritionRecommendations(region: string, gaps: Record<string, number>): string[] {
    const recommendations: string[] = [];
    const regionLower = region.toLowerCase();
    
    if (regionLower.includes('mediterranean')) {
      if (gaps.fat > 0) recommendations.push('Try Mediterranean staples: olive oil, nuts, fatty fish');
      if (gaps.fiber > 0) recommendations.push('Include Mediterranean basics: whole grains, legumes, vegetables');
    } else if (regionLower.includes('asian')) {
      if (gaps.protein > 0) recommendations.push('Try traditional proteins: tofu, tempeh, fish');
      if (gaps.fiber > 0) recommendations.push('Add Asian vegetables: bok choy, broccoli, seaweed');
    } else if (regionLower.includes('latin')) {
      if (gaps.protein > 0) recommendations.push('Include traditional proteins: beans, lentils, lean meats');
      if (gaps.fiber > 0) recommendations.push('Add Latin staples: quinoa, black beans, peppers');
    }
    
    return recommendations;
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