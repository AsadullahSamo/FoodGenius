import api from './api';

export interface User {
  id: string;
  name: string;
  createdAt: string;
  recipesCount?: number;
}

export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

export const userService = {
  /**
   * Get all users from the backend
   */
  getAllUsers: async (params?: { limit?: number; offset?: number }): Promise<User[]> => {
    const response = await api.get<ApiResponse<User[]>>('/auth/users', { params });
    
    if (!response.data.success) {
      throw new Error(response.data.message || 'Failed to fetch users');
    }
    
    return response.data.data;
  },

  /**
   * Get user recipes count
   */
  getUserRecipesCount: async (userId: string): Promise<number> => {
    try {
      const response = await api.get('/recipes', {
        params: { userId, limit: 1000 }
      });
      
      return response.data.success ? response.data.data.length : 0;
    } catch {
      return 0;
    }
  }
};

export default userService;