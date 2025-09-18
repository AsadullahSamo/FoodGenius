import { create } from 'zustand';
import axios, { AxiosError } from 'axios';
import api from '../services/api';
import type { AuthStore, RegisterData, AuthApiResponse, ApiErrorResponse, LoginData } from '../types/auth';

const useAuthStore = create<AuthStore>((set) => ({
  // State
  isAuthenticated: false,
  user: null,
  loading: false,
  error: null,

  // Actions
  login: async (credentials: LoginData): Promise<void> => {
    set({ loading: true, error: null });

    try {
      const response = await api.post<AuthApiResponse>('/auth/login', credentials);
      
      const { user, token } = response.data.data;
      localStorage.setItem('authToken', token);
      
      set({
        isAuthenticated: true,
        user,
        loading: false,
        error: null,
      });
    } catch (error) {
      const axiosError = error as AxiosError<ApiErrorResponse>;
      let errorMessage = 'Login failed. Please try again.';
      
      if (axiosError.response?.status === 401) {
        errorMessage = 'Invalid email or password';
      } else if (axiosError.response?.data?.message) {
        errorMessage = axiosError.response.data.message;
      } else if (axiosError.code === 'NETWORK_ERROR' || !axiosError.response) {
        errorMessage = 'Unable to connect. Please try again.';
      }
      
      set({
        isAuthenticated: false,
        user: null,
        loading: false,
        error: errorMessage,
      });
      throw error;
    }
  },

  register: async (userData: RegisterData): Promise<void> => {
    set({ loading: true, error: null });

    try {
      const response = await api.post<AuthApiResponse>('/auth/register', {
        name: userData.name,
        email: userData.email,
        password: userData.password,
      });
      
      const { user, token } = response.data.data;
      localStorage.setItem('authToken', token);
      
      set({
        isAuthenticated: true,
        user,
        loading: false,
        error: null,
      });
    } catch (error) {
      const axiosError = error as AxiosError<ApiErrorResponse>;
      let errorMessage = 'Registration failed. Please try again.'
      
      if (axiosError.response?.status === 409) {
        errorMessage = 'Email already exists';
      } else if (axiosError.response?.status === 500) {
        errorMessage = 'Registration completed but login failed. Please try logging in with your credentials.';
      } else if (axiosError.response?.data?.message) {
        errorMessage = axiosError.response.data.message;
      } else if (axiosError.code === 'NETWORK_ERROR' || !axiosError.response) {
        errorMessage = 'Unable to connect. Please try again.';
      }
      
      set({
        isAuthenticated: false,
        user: null,
        loading: false,
        error: errorMessage,
      });
      throw error;
    }
  },

  logout: (): void => {
    localStorage.removeItem('authToken');
    set({
      isAuthenticated: false,
      user: null,
      loading: false,
      error: null,
    });
  },

  clearError: (): void => {
    set({ error: null });
  },

  initializeAuth: async (): Promise<void> => {
    const token = localStorage.getItem('authToken');
    if (!token) {
      set({
        isAuthenticated: false,
        user: null,
        loading: false,
        error: null,
      });
      return;
    }

    set({ loading: true });

    try {
      // Validate token with backend
      await api.get('/meal-plans');
      
      // Get user profile data
      let userData;
      try {
        const profileResponse = await api.patch('/auth/profile', {
          dietaryPreferences: {}
        });
        userData = profileResponse.data.data;
      } catch (profileError) {
        // Extract basic info from token if profile request fails
        const tokenPayload = JSON.parse(atob(token.split('.')[1]));
        userData = {
          id: tokenPayload.sub,
          name: '',
          email: tokenPayload.email,
          createdAt: '',
        };
      }
      
      const user = {
        id: userData.id,
        name: userData.name || '',
        email: userData.email,
        createdAt: userData.createdAt || '',
      };
      
      set({
        isAuthenticated: true,
        user,
        loading: false,
        error: null,
      });
    } catch (error) {
      // Clear authentication state for invalid tokens
      localStorage.removeItem('authToken');
      set({
        isAuthenticated: false,
        user: null,
        loading: false,
        error: null,
      });
    }
  },
}));

// Set up axios interceptor to include auth token in requests
axios.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('authToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Set up axios interceptor to handle token expiration
axios.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('authToken');
    }
    return Promise.reject(error);
  }
);

export default useAuthStore;