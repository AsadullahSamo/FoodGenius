import {
  AIMealSuggestion,
  NutritionRecommendation,
  MitigationSuggestion,
  AIMealPlanParams,
  NutritionAnalysisParams,
  CalorieMitigationParams,
  AIServiceError
} from '../types/ai';

class AIService {
  private apiKey: string | null = null;
  private groqApiKey: string | null = null;
  private isInitialized = false;
  private baseURL = 'https://openrouter.ai/api/v1/chat/completions';
  private groqBaseURL = 'https://api.groq.com/openai/v1/chat/completions';

  constructor() {
    this.initialize();
  }

  private initialize(): void {
    try {
      this.apiKey = import.meta.env.VITE_OPENROUTER_API_KEY;
      this.groqApiKey = import.meta.env.VITE_GROQ_API_KEY;

      if (!this.apiKey && !this.groqApiKey) {
        console.warn('No AI service API keys found. AI features will be disabled.');
        return;
      }

      this.isInitialized = true;
      console.log('AI service initialized successfully');
      console.log('Available providers:', {
        openRouter: !!this.apiKey,
        groq: !!this.groqApiKey
      });
    } catch (error) {
      console.error('Failed to initialize AI service:', error);
      this.handleError(error, 'INITIALIZATION_ERROR');
    }
  }

  private handleError(error: any, code: string): AIServiceError {
    const aiError: AIServiceError = {
      message: error?.message || 'Unknown AI service error',
      code,
      details: error
    };
    
    console.error(`AI Service Error [${code}]:`, aiError);
    return aiError;
  }

  private async makeRequest<T>(prompt: string, fallbackData: T, context?: string): Promise<T> {
    if (!this.isInitialized) {
      console.warn('AI service not initialized, returning fallback data');
      return fallbackData;
    }

    // Try OpenRouter API first if available
    if (this.apiKey) {
      try {
        console.log(`--- OpenRouter AI Request Start ${context ? `(${context})` : ''} ---`);
        console.log('Full prompt:', prompt);
        console.log('Expected fallback data shape:', fallbackData);

        const response = await fetch(this.baseURL, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${this.apiKey}`,
            'HTTP-Referer': window.location.origin,
            'X-Title': 'AffordableMeals',
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            model: 'meta-llama/llama-3.3-70b-instruct:free',
            messages: [
              {
                role: 'user',
                content: prompt
              }
            ],
            temperature: 0.7,
            max_tokens: 2000
          })
        });

        if (!response.ok) {
          const errorText = await response.text();
          const error = new Error(`OpenRouter HTTP error! status: ${response.status}, message: ${errorText}`);
          (error as any).status = response.status;
          throw error;
        }

        const data = await response.json();
        console.log('Raw response from OpenRouter:', data);

        const content = data.choices?.[0]?.message?.content;
        if (!content) {
          throw new Error('No content in OpenRouter response');
        }

        // Try to parse JSON response
        try {
          // Clean the response - remove markdown code blocks if present
          const cleanContent = content.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
          const parsed = JSON.parse(cleanContent);
          console.log('Parsed JSON from OpenRouter:', parsed);
          return parsed as T;
        } catch (parseError) {
          console.error('JSON.parse failed for OpenRouter response:', parseError);
          console.error('Raw content that failed to parse:', content);
          throw new Error('Failed to parse OpenRouter response');
        }
      } catch (error: any) {
        console.error('OpenRouter API request failed:', error);
        
        // Check if it's a rate limit error or any other error that should trigger fallback
        const shouldFallback = (
          error.status === 429 || // Too Many Requests
          error.status === 503 || // Service Unavailable
          error.status === 502 || // Bad Gateway
          error.status >= 500 ||  // Any server error
          error.message?.toLowerCase().includes('rate limit') ||
          error.message?.toLowerCase().includes('too many requests') ||
          error.name === 'TypeError' // Network errors
        );

        if (shouldFallback && this.groqApiKey) {
          console.warn('OpenRouter failed, attempting fallback to Groq...');
          return this.makeGroqRequest(prompt, fallbackData, context);
        }
        
        console.warn('OpenRouter failed and no Groq fallback available, returning fallback data');
        this.handleError(error, 'OPENROUTER_API_ERROR');
        return fallbackData;
      }
    }

    // If no OpenRouter key, try Groq directly
    if (this.groqApiKey) {
      console.log('No OpenRouter API key, trying Groq directly...');
      return this.makeGroqRequest(prompt, fallbackData, context);
    }

    // No API keys available
    console.warn('No API keys available, returning fallback data');
    return fallbackData;
  }

  private async makeGroqRequest<T>(prompt: string, fallbackData: T, context?: string, retryCount: number = 0): Promise<T> {
    if (!this.groqApiKey) {
      console.warn('Groq API key not available, returning fallback data');
      return fallbackData;
    }

    try {
      console.log(`--- Groq AI Request Start ${context ? `(${context})` : ''} ${retryCount > 0 ? `(Retry ${retryCount})` : ''} ---`);
      console.log('Full prompt:', prompt);

      // Adjust max_tokens based on retry attempt
      const maxTokens = retryCount === 0 ? 4000 : 3000;

      const response = await fetch(this.groqBaseURL, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.groqApiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model: 'llama-3.3-70b-versatile',
          messages: [
            {
              role: 'user',
              content: retryCount > 0 
                ? `${prompt}\n\nIMPORTANT: Keep your response concise. Generate exactly 3 meals (not 4-5) to ensure the response fits within token limits.`
                : prompt
            }
          ],
          temperature: 0.7,
          max_tokens: maxTokens
        })
      });

      if (!response.ok) {
        const errorText = await response.text();
        const error = new Error(`Groq HTTP error! status: ${response.status}, message: ${errorText}`);
        (error as any).status = response.status;
        throw error;
      }

      const data = await response.json();
      console.log('Raw response from Groq:', data);

      const content = data.choices?.[0]?.message?.content;
      const finishReason = data.choices?.[0]?.finish_reason;

      if (!content) {
        throw new Error('No content in Groq response');
      }

      // Check if response was truncated
      if (finishReason === 'length' && retryCount === 0) {
        console.warn('Groq response was truncated (finish_reason: length). Retrying with shorter request...');
        return this.makeGroqRequest(prompt, fallbackData, context, retryCount + 1);
      }

      // Try to parse JSON response
      try {
        // Clean the response - remove markdown code blocks if present
        const cleanContent = content.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
        const parsed = JSON.parse(cleanContent);
        console.log('Parsed JSON from Groq:', parsed);
        return parsed as T;
      } catch (parseError) {
        console.error('JSON.parse failed for Groq response:', parseError);
        console.error('Raw content that failed to parse:', content);
        console.error('Finish reason:', finishReason);
        
        // If truncated and haven't retried, try again with shorter request
        if ((finishReason === 'length' || content.length > 7000) && retryCount === 0) {
          console.warn('Detected truncated JSON. Retrying with request for fewer meals...');
          return this.makeGroqRequest(prompt, fallbackData, context, retryCount + 1);
        }
        
        console.warn('Returning fallback data due to Groq parse failure');
        return fallbackData;
      }
    } catch (error: any) {
      console.error('Groq API request failed:', error);
      this.handleError(error, 'GROQ_API_ERROR');
      console.warn('Returning fallback data due to Groq failure');
      return fallbackData;
    }
  }

  private safeJoin(value: any, fallback: string = 'none specified'): string {
    if (!value) return fallback;
    if (Array.isArray(value)) return value.join(', ') || fallback;
    if (typeof value === 'string') return value;
    if (typeof value === 'object' && value !== null) {
      const values = Object.values(value).filter(v => v && typeof v === 'string');
      return values.length > 0 ? values.join(', ') : fallback;
    }
    return String(value) || fallback;
  }

  async generateCulturalMealPlan(params: AIMealPlanParams): Promise<AIMealSuggestion[]> {
    const { userProfile, budget, mealType } = params;

    const budgetTier = Number(budget) <= 25 ? 'low' : Number(budget) <= 50 ? 'medium' : 'high';
    const budgetGuidance = budgetTier === 'high' 
      ? 'With this generous budget, focus on premium ingredients like high-quality proteins, organic produce, specialty items, and gourmet ingredients. Suggest recipes that showcase expensive ingredients and sophisticated cooking techniques.'
      : budgetTier === 'medium'
      ? 'With this moderate budget, balance quality ingredients with cost-effectiveness. Include some premium elements while maintaining affordability.'
      : 'With this budget, focus on affordable, nutritious ingredients while maximizing value and taste.';

    const formattedBudget = Number(budget) || 0;
    const currency = userProfile.currency || 'USD';
    const formattedBudgetStr = new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(formattedBudget);

    const prompt = `
    Generate 3 culturally appropriate ${mealType} meal suggestions for a user with the following profile:
    - Cultural Background: ${userProfile.area_region ?? 'General'}, ${userProfile.origin_region ?? 'General'}
    - Daily Budget: ${formattedBudgetStr} (${currency}) - ${budgetTier.toUpperCase()} budget tier
    - Weight: ${userProfile.weight ?? 'not specified'}kg
    - Height: ${userProfile.height ?? 'not specified'}cm
    - Age: ${userProfile.age ?? 'not specified'}
    - Gender: ${userProfile.gender ?? "not specified"}
    - Daily Calorie Target: ${userProfile.daily_calorie_target ?? 'not specified'}
    - Dietary Preferences: ${this.safeJoin(userProfile.dietary_preferences)}
    - Health Conditions: ${this.safeJoin(userProfile.health_conditions)}
    - Sustainability Goal: ${userProfile.sustainability_goal ?? 'not specified'}

    BUDGET GUIDANCE: ${budgetGuidance}

    IMPORTANT BUDGET CONSTRAINT:
    - You will generate multiple recipe suggestions for this specific meal type (${mealType}).
    - The user is expected to select **one recipe from each meal type** (e.g., one breakfast, one lunch, one dinner) to build a full day of meals.
    - Therefore, the **combined total estimated cost of one recipe from breakfast + one from lunch + one from dinner must NOT exceed the total daily budget of ${formattedBudgetStr} (${currency})**.
    - Use this constraint to proportionally guide the estimated_cost for each recipe in this set.
    - For example, if the user has a daily budget of $15, then breakfast suggestions should generally stay below ~$4–$5, lunch ~$5–$6, and dinner ~$5–$6.

    Please provide culturally authentic recipes that reflect the user's background and budget. For higher budgets, include premium ingredients and techniques. For lower budgets, prioritize affordable, healthy, and nutritious options.

    Include detailed step-by-step cooking instructions (at least 4–6 steps per recipe).

    Return ONLY a valid JSON array with the following structure for each meal (all monetary values MUST be in ${currency}). Values like estimated_cost, calories, and nutrition details must be estimated based on the ingredients used and should vary realistically per recipe.
    [
      {
        "name": "Recipe Name",
        "description": "Brief description of the recipe",
        "ingredients": ["ingredient1", "ingredient2", "ingredient3"],
        "instructions": ["step1", "step2", "step3", "step4", "step5"],
        "estimated_cost": estimated number in ${currency},  // Must be realistic and reflect ingredient prices
        "calories": estimated number,  // Total calories for the meal
        "cultural_relevance_score": number between 0.0 and 1.0,
        "nutrition_info": {
          "protein": number (grams),
          "carbs": number (grams),
          "fat": number (grams),
          "fiber": number (grams)
        }
      }
    ]


    Ensure the response is valid JSON without any markdown formatting or extra text.
    `;

    const hasRegion = Boolean(userProfile.area_region && userProfile.area_region.trim());
    const region = hasRegion ? userProfile.area_region!.trim() : null;

    const fallbackData: AIMealSuggestion[] = [
      {
      name: hasRegion ? `Traditional ${region} ${mealType}` : `General ${mealType}`,
      description: hasRegion
        ? `A culturally appropriate ${mealType} from ${region}`
        : `A ${mealType} option suitable for various regions`,
      ingredients: ['Rice', 'Vegetables', 'Spices'],
      instructions: [
        'Cook rice according to package instructions',
        'Prepare vegetables by washing and chopping',
        'Heat oil in a pan over medium heat',
        'Add spices and cook for 30 seconds',
        'Add vegetables and cook until tender',
        'Season with salt and pepper to taste'
      ],
      estimated_cost: Number(budget) * 0.8,
      calories: mealType === 'breakfast' ? 300 : mealType === 'lunch' ? 500 : 600,
      cultural_relevance_score: 0.8,
      nutrition_info: {
        protein: 15,
        carbs: 45,
        fat: 10,
        fiber: 5
      },
      image_url: ''
      }
    ];

    const rawMeals = await this.makeRequest(prompt, fallbackData, `${mealType} for ${userProfile.origin_region || 'Unknown'} user`);

    const mealsWithImages: AIMealSuggestion[] = await Promise.all(
      rawMeals.map(async (meal) => {
        const imageUrl = await this.fetchImageFromPixabay(meal.name);
        return {
          ...meal,
          image_url: imageUrl
        };
      })
    );

    return mealsWithImages;
  }

  private async fetchImageFromPixabay(query: string): Promise<string> {
    try {
      const API_KEY = import.meta.env.VITE_PIXABAY_API_KEY;
      if (!API_KEY) {
        console.warn('Pixabay API key not found.');
        return this.getFallbackImage(query);
      }

      const pixabayUrl = `https://pixabay.com/api/?key=${API_KEY}&q=${encodeURIComponent(query)}&image_type=photo&category=food&per_page=3&safesearch=true`;

      const response = await fetch(pixabayUrl, {
        method: 'GET',
        headers: {
          'Accept': 'application/json'
        }
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data = await response.json();
      const image = data.hits?.[0];
      return image?.webformatURL || this.getFallbackImage(query);
    } catch (error) {
      console.error('Failed to fetch image from Pixabay:', error);
      return this.getFallbackImage(query);
    }
  }

  private getFallbackImage(query: string): string {
    const foodImages = [
      'https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?w=400&h=300&fit=crop&crop=center', // food prep
      'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=400&h=300&fit=crop&crop=center', // food bowl
      'https://images.unsplash.com/photo-1565299624946-b28f40a0ca4b?w=400&h=300&fit=crop&crop=center', // pizza
      'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400&h=300&fit=crop&crop=center', // salad
      'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=400&h=300&fit=crop&crop=center'  // burger
    ];
    
    const hash = query.split('').reduce((a, b) => {
      a = ((a << 5) - a) + b.charCodeAt(0);
      return a & a;
    }, 0);
    
    const imageIndex = Math.abs(hash) % foodImages.length;
    return foodImages[imageIndex];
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
      
      Budget: ${culturalPreferences.budget_max || 'not specified'}
      Dietary Restrictions: ${this.safeJoin(culturalPreferences.dietary_restrictions, 'none')}
      Health Conditions: ${this.safeJoin(culturalPreferences.health_conditions, 'none')}
      
      Provide culturally appropriate food recommendations to bridge nutrition gaps.
      
      Return ONLY a valid JSON array with this structure:
      [
        {
          "nutrient": "nutrient name",
          "current_amount": 0,
          "recommended_amount": 0,
          "gap": 0,
          "suggested_foods": ["food1", "food2"],
          "cultural_alternatives": ["cultural_food1", "cultural_food2"]
        }
      ]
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
      - Health Conditions: ${this.safeJoin(userProfile.health_conditions, 'none')}
      
      Current Meals: ${currentMeals.map(meal => meal.title || 'Unnamed meal').join(', ')}
      
      Provide culturally sensitive suggestions to reduce calorie intake while maintaining nutritional balance.
      
      Return ONLY a valid JSON array with this structure:
      [
        {
          "type": "portion_reduction",
          "description": "description of suggestion",
          "calorie_reduction": 0,
          "alternative_recipe": "optional recipe name",
          "portion_adjustment": 0.0,
          "cultural_appropriateness": 0.0
        }
      ]
    `;

    const fallbackData: MitigationSuggestion[] = [
      {
        type: "portion_reduction",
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
    const hasOpenRouterKey = !!import.meta.env.VITE_OPENROUTER_API_KEY;
    const hasGroqKey = !!import.meta.env.VITE_GROQ_API_KEY;
    return {
      initialized: this.isInitialized,
      hasApiKey: hasOpenRouterKey || hasGroqKey
    };
  }
}

// Export singleton instance
export const aiService = new AIService();
export default aiService;