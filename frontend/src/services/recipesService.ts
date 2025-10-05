import api from './api';
import type { Recipe } from '../types/dashboard';

export interface RecipeReview {
  id: string;
  userId: string;
  rating: number;
  comment?: string;
  createdAt: string;
  helpfulnessVotes?: number;
  isModerated?: boolean;
}

export interface RecipeWithReviews extends Recipe {
  reviewCount?: number;
  averageRating?: number;
  reviews?: RecipeReview[];
}

export interface CreateReviewPayload {
  rating: number;
  comment?: string;
}

export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

export const recipesService = {
  /**
   * Get recipes with optional user filtering and pagination
   */
  getRecipes: async (params?: {
    userId?: string;
    limit?: number;
    offset?: number;
  }): Promise<Recipe[]> => {
    const response = await api.get<ApiResponse<Recipe[]>>('/recipes', { params });
    
    if (!response.data.success) {
      throw new Error(response.data.message || 'Failed to fetch recipes');
    }
    
    return response.data.data;
  },

  /**
   * Get recipe by ID
   */
  getRecipeById: async (recipeId: string): Promise<Recipe> => {
    const response = await api.get<ApiResponse<Recipe>>(`/recipes/${recipeId}`);
    
    if (!response.data.success) {
      throw new Error(response.data.message || 'Failed to fetch recipe');
    }
    
    return response.data.data;
  },

  /**
   * Get reviews for a recipe
   */
  getRecipeReviews: async (recipeId: string, params?: {
    limit?: number;
    offset?: number;
  }): Promise<RecipeReview[]> => {
    const response = await api.get<ApiResponse<RecipeReview[]>>(`/recipes/${recipeId}/reviews`, { params });
    
    if (!response.data.success) {
      throw new Error(response.data.message || 'Failed to fetch reviews');
    }
    
    return response.data.data;
  },

  /**
   * Create a review for a recipe
   */
  createReview: async (recipeId: string, payload: CreateReviewPayload): Promise<RecipeReview> => {
    const response = await api.post<ApiResponse<RecipeReview>>(`/recipes/${recipeId}/reviews`, payload);
    
    if (!response.data.success) {
      throw new Error(response.data.message || 'Failed to submit review');
    }
    
    return response.data.data;
  },

  /**
   * Update a review
   */
  updateReview: async (reviewId: string, payload: Partial<CreateReviewPayload>): Promise<RecipeReview> => {
    const response = await api.put<ApiResponse<RecipeReview>>(`/reviews/${reviewId}`, payload);
    
    if (!response.data.success) {
      throw new Error(response.data.message || 'Failed to update review');
    }
    
    return response.data.data;
  },

  /**
   * Delete a review
   */
  deleteReview: async (reviewId: string): Promise<void> => {
    const response = await api.delete<ApiResponse<void>>(`/reviews/${reviewId}`);
    
    if (!response.data.success) {
      throw new Error(response.data.message || 'Failed to delete review');
    }
  },

};

export default recipesService;