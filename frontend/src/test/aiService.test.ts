import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { User } from '../types/auth';
import type { AIMealPlanParams } from '../types/ai';

// Mock fetch globally
const mockFetch = vi.fn();
vi.stubGlobal('fetch', mockFetch);

describe('AIService', () => {
  let mockUser: User;
  let aiService: any;

  beforeEach(async () => {
    vi.clearAllMocks();
    
    // Set environment variable before importing
    vi.stubEnv('VITE_OPENROUTER_API_KEY', 'test-api-key');
    
    // Import fresh service
    const serviceModule = await import('../services/aiService');
    aiService = serviceModule.aiService;

    mockUser = {
      id: 'test-user-id',
      name: 'Test User',
      email: 'test@example.com',
      origin_region: 'Asian',
      area_region: 'Sindh',
      dietary_preferences: ['vegetarian'],
      health_conditions: [],
      weight: 70,
      height: 175,
      age: 30,
      gender: 'male',
      daily_calorie_target: 2000,
      health_goals: ['weight_loss'],
      createdAt: '2024-01-01T00:00:00Z'
    };


  });

  describe('initialization', () => {
    it('should initialize successfully with API key', () => {
      expect(aiService.isAvailable()).toBe(true);
    });

    it('should return correct status', () => {
      const status = aiService.getStatus();
      expect(status.initialized).toBe(true);
      expect(status.hasApiKey).toBe(true);
    });
  });

  describe('generateCulturalMealPlan', () => {
    it('should generate cultural meal suggestions successfully', async () => {
      const mockParams: AIMealPlanParams = {
        userProfile: mockUser,
        budget: 50,
        mealType: 'breakfast'
      };

      const mockResponse = [
        {
          name: 'Traditional Sindhi Breakfast',
          description: 'A healthy traditional breakfast',
          ingredients: ['Rice', 'Vegetables', 'Spices'],
          instructions: ['Cook rice', 'Prepare vegetables', 'Season with spices'],
          estimated_cost: 15,
          calories: 300,
          cultural_relevance_score: 0.9,
          nutrition_info: {
            protein: 12,
            carbs: 45,
            fat: 8,
            fiber: 6
          },
          image_url: 'https://example.com/image.jpg'
        }
      ];

      // Mock the AI API call
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          choices: [{
            message: {
              content: JSON.stringify(mockResponse)
            }
          }]
        })
      });

      // Mock the image API call to return the original image URL
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          success: true,
          image_url: 'https://example.com/image.jpg'
        })
      });

      const result = await aiService.generateCulturalMealPlan(mockParams);

      expect(result).toEqual(mockResponse);
      expect(mockFetch).toHaveBeenCalledWith(
        'https://openrouter.ai/api/v1/chat/completions',
        expect.objectContaining({
          method: 'POST',
          headers: expect.objectContaining({
            'Authorization': 'Bearer test-api-key',
            'Content-Type': 'application/json'
          })
        })
      );
    });

    it('should return fallback data on API failure', async () => {
      const mockParams: AIMealPlanParams = {
        userProfile: mockUser,
        budget: 50,
        mealType: 'breakfast'
      };

      mockFetch.mockRejectedValue(new Error('API Error'));

      const result = await aiService.generateCulturalMealPlan(mockParams);

      expect(result).toHaveLength(1);
      expect(result[0].name).toContain('Traditional Sindh breakfast');
    });

    it('should return fallback data on JSON parse error', async () => {
      const mockParams: AIMealPlanParams = {
        userProfile: mockUser,
        budget: 50,
        mealType: 'breakfast'
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          choices: [{
            message: {
              content: 'invalid json'
            }
          }]
        })
      });

      const result = await aiService.generateCulturalMealPlan(mockParams);

      expect(result).toHaveLength(1);
      expect(result[0].name).toContain('Traditional Sindh breakfast');
    });
  });

  describe('service availability', () => {
    it('should report availability correctly when initialized', () => {
      expect(aiService.isAvailable()).toBe(true);
    });

    it('should return correct status information', () => {
      const status = aiService.getStatus();
      
      expect(status).toHaveProperty('initialized');
      expect(status).toHaveProperty('hasApiKey');
      expect(status.initialized).toBe(true);
      expect(status.hasApiKey).toBe(true);
    });
  });
});