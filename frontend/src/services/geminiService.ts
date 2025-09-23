import { GoogleGenerativeAI } from '@google/generative-ai';
import {
  GeminiMealSuggestion,
  NutritionRecommendation,
  MitigationSuggestion,
  GeminiMealPlanParams,
  NutritionAnalysisParams,
  CalorieMitigationParams,
  GeminiServiceError
} from '../types/gemini';

class GeminiService {
  private genAI: GoogleGenerativeAI | null = null;
  private model: any = null;
  private isInitialized = false;

  constructor() {
    this.initialize();
  }

  private initialize(): void {
    try {
      const apiKey = import.meta.env.VITE_GEMINI_API_KEY || import.meta.env.GEMINI_API_KEY;
      
      if (!apiKey) {
        console.warn('Gemini API key not found. AI features will be disabled.');
        return;
      }

      this.genAI = new GoogleGenerativeAI(apiKey);
      this.model = this.genAI.getGenerativeModel({ model: 'gemini-pro' });
      this.isInitialized = true;
      
      console.log('Gemini AI service initialized successfully');
    } catch (error) {
      console.error('Failed to initialize Gemini AI service:', error);
      this.handleError(error, 'INITIALIZATION_ERROR');
    }
  }

  private handleError(error: any, code: string): GeminiServiceError {
    const geminiError: GeminiServiceError = {
      message: error?.message || 'Unknown Gemini AI error',
      code,
      details: error
    };
    
    console.error(`Gemini Service Error [${code}]:`, geminiError);
    return geminiError;
  }

  private async makeRequest<T>(prompt: string, fallbackData: T): Promise<T> {
    if (!this.isInitialized || !this.model) {
      console.warn('Gemini AI not initialized, returning fallback data');
      return fallbackData;
    }

    try {
      const result = await this.model.generateContent(prompt);
      const response = await result.response;
      const text = response.text();
      
      // Try to parse JSON response
      try {
        return JSON.parse(text);
      } catch (parseError) {
        console.warn('Failed to parse Gemini response as JSON, returning fallback data');
        return fallbackData;
      }
    } catch (error) {
      console.error('Gemini API request failed:', error);
      this.handleError(error, 'API_REQUEST_ERROR');
      return fallbackData;
    }
  }

  async generateCulturalMealPlan(params: GeminiMealPlanParams): Promise<GeminiMealSuggestion[]> {
    const { userProfile, budget, mealType } = params;
    
    const prompt = `
      Generate 3-5 culturally appropriate ${mealType} meal suggestions for a user with the following profile:
      - Cultural Background: ${userProfile.origin_region || 'General'} from ${userProfile.area_region || 'General'}
      - Budget: $${budget}
      - Weight: ${userProfile.weight || 'not specified'}kg
      - Height: ${userProfile.height || 'not specified'}cm
      - Age: ${userProfile.age || 'not specified'}
      - Gender: ${userProfile.gender || "Assume it from the other available information"}
      - Daily Calorie Target: ${userProfile.daily_calorie_target || 'not specified'}
      - Health Goals: ${userProfile.health_goals?.join(', ') || 'none specified'}
      - Dietary Preferences: ${userProfile.dietary_preferences?.join(', ') || 'none specified'}
      - Health Conditions: ${userProfile.health_conditions?.join(', ') || 'none specified'}

      Please provide culturally authentic recipes that fit within the budget and consider the user's health profile.
      
      Return the response as a JSON array with the following structure for each meal:
      {
        "name": "Recipe Name",
        "description": "Brief description",
        "ingredients": ["ingredient1", "ingredient2"],
        "instructions": ["step1", "step2"],
        "estimated_cost": 0.00,
        "calories": 0,
        "cultural_relevance_score": 0.0,
        "nutrition_info": {
          "protein": 0,
          "carbs": 0,
          "fat": 0,
          "fiber": 0
        }
      }
    `;

    const fallbackData: GeminiMealSuggestion[] = [
      {
        name: `Traditional ${userProfile.area_region || 'General'} ${mealType}`,
        description: `A culturally appropriate ${mealType} from ${userProfile.area_region || 'General'}`,
        ingredients: ['Rice', 'Vegetables', 'Spices'],
        instructions: ['Cook rice', 'Prepare vegetables', 'Season with spices'],
        estimated_cost: budget * 0.8,
        calories: mealType === 'breakfast' ? 300 : mealType === 'lunch' ? 500 : 600,
        cultural_relevance_score: 0.8,
        nutrition_info: {
          protein: 15,
          carbs: 45,
          fat: 10,
          fiber: 5
        }
      }
    ];

    return this.makeRequest(prompt, fallbackData);
  }

  async analyzeNutritionGap(params: NutritionAnalysisParams): Promise<NutritionRecommendation[]> {
    const { currentNutrition, targetNutrition, culturalPreferences } = params;
    
    const prompt = `
      Analyze the nutrition gap for a user from ${culturalPreferences.origin_region} (${culturalPreferences.area_region}) with:
      
      Current Nutrition:
      - Calories: ${currentNutrition.calories}
      - Protein: ${currentNutrition.protein}g
      - Carbs: ${currentNutrition.carbohydrates}g
      - Fat: ${currentNutrition.fat}g
      - Fiber: ${currentNutrition.fiber}g
      
      Target Nutrition:
      - Calories: ${targetNutrition.calories}
      - Protein: ${targetNutrition.protein}g
      - Carbs: ${targetNutrition.carbohydrates}g
      - Fat: ${targetNutrition.fat}g
      - Fiber: ${targetNutrition.fiber}g
      
      Budget: $${culturalPreferences.budget_max || 'not specified'}
      Dietary Restrictions: ${culturalPreferences.dietary_restrictions?.join(', ') || 'none'}
      Health Conditions: ${culturalPreferences.health_conditions?.join(', ') || 'none'}
      
      Provide culturally appropriate food recommendations to bridge nutrition gaps.
      
      Return as JSON array with structure:
      {
        "nutrient": "nutrient name",
        "current_amount": 0,
        "recommended_amount": 0,
        "gap": 0,
        "suggested_foods": ["food1", "food2"],
        "cultural_alternatives": ["cultural_food1", "cultural_food2"]
      }
    `;

    const fallbackData: NutritionRecommendation[] = [
      {
        nutrient: 'Protein',
        current_amount: currentNutrition.protein || 0,
        recommended_amount: targetNutrition.protein,
        gap: targetNutrition.protein - (currentNutrition.protein || 0),
        suggested_foods: ['Chicken', 'Fish', 'Legumes'],
        cultural_alternatives: ['Traditional protein sources from your region']
      }
    ];

    return this.makeRequest(prompt, fallbackData);
  }

  async generateMitigationSuggestions(params: CalorieMitigationParams): Promise<MitigationSuggestion[]> {
    const { excessCalories, userProfile, currentMeals } = params;
    
    const prompt = `
      Generate calorie mitigation suggestions for a user from ${userProfile.origin_region || 'General'} (${userProfile.area_region || 'General'}) who has exceeded their daily calorie target by ${excessCalories} calories.
      
      User Profile:
      - Weight: ${userProfile.weight || 'not specified'}kg
      - Height: ${userProfile.height || 'not specified'}cm
      - Daily Calorie Target: ${userProfile.daily_calorie_target || 'not specified'}
      - Health Goals: ${userProfile.health_goals?.join(', ') || 'none'}
      
      Current Meals: ${currentMeals.map(meal => meal.title || 'Unnamed meal').join(', ')}
      
      Provide culturally sensitive suggestions to reduce calorie intake while maintaining nutritional balance.
      
      Return as JSON array with structure:
      {
        "type": "portion_reduction" | "recipe_substitution" | "meal_replacement",
        "description": "description of suggestion",
        "calorie_reduction": 0,
        "alternative_recipe": "optional recipe name",
        "portion_adjustment": 0.0,
        "cultural_appropriateness": 0.0
      }
    `;

    const fallbackData: MitigationSuggestion[] = [
      {
        type: 'portion_reduction',
        description: 'Reduce portion sizes by 20% to lower calorie intake',
        calorie_reduction: Math.round(excessCalories * 0.5),
        portion_adjustment: 0.8,
        cultural_appropriateness: 0.9
      }
    ];

    return this.makeRequest(prompt, fallbackData);
  }

  isAvailable(): boolean {
    return this.isInitialized;
  }

  getStatus(): { initialized: boolean; hasApiKey: boolean } {
    const hasApiKey = !!(import.meta.env.VITE_GEMINI_API_KEY || import.meta.env.GEMINI_API_KEY);
    return {
      initialized: this.isInitialized,
      hasApiKey
    };
  }
}

// Export singleton instance
export const geminiService = new GeminiService();
export default geminiService;