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
  fieldErrors: {},

  // Actions
  login: async (credentials: LoginData): Promise<void> => {
    set({ loading: true, error: null, fieldErrors: {} });

    try {
      const response = await api.post<AuthApiResponse>('/auth/login', credentials);
      
      const { user, token } = response.data.data;
      localStorage.setItem('authToken', token);
      
      set({
        isAuthenticated: true,
        user,
        loading: false,
        error: null,
        fieldErrors: {},
      });
    } catch (error) {
      const axiosError = error as AxiosError<ApiErrorResponse>;
      let fieldErrors: { [field: string]: string } = {};
      let generalError: string | null = null;
      
      if (axiosError.response?.status === 400 && axiosError.response.data?.errors) {
        fieldErrors = axiosError.response.data.errors;
      } else if (axiosError.response?.status === 401) {
        generalError = axiosError.response.data?.message || 'Invalid email or password';
      } else {
        generalError = axiosError.response?.data?.message || 'Login failed. Please try again.';
      }
      
      set({
        isAuthenticated: false,
        user: null,
        loading: false,
        error: generalError,
        fieldErrors,
      });
      throw error;
    }
  },

  register: async (userData: RegisterData): Promise<void> => {
    set({ loading: true, error: null, fieldErrors: {} });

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
        fieldErrors: {},
      });
    } catch (error) {
      const axiosError = error as AxiosError<ApiErrorResponse>;
      let fieldErrors: { [field: string]: string } = {};
      let generalError: string | null = null;
      
      if (axiosError.response?.status === 400 && axiosError.response.data?.errors) {
        fieldErrors = axiosError.response.data.errors;
      } else if (axiosError.response?.status === 409) {
        if (axiosError.response.data?.errors) {
          fieldErrors = axiosError.response.data.errors;
        } else {
          const backendMessage = axiosError.response.data?.message || '';
          if (backendMessage.toLowerCase().includes('email')) {
            fieldErrors = { email: 'This email is already registered' };
          } else {
            generalError = backendMessage || 'Registration failed. Please try again.';
          }
        }
      } else {
        generalError = axiosError.response?.data?.message || 'Registration failed. Please try again.';
      }
      
      set({
        isAuthenticated: false,
        user: null,
        loading: false,
        error: generalError,
        fieldErrors,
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
      fieldErrors: {},
    });
  },

  clearError: (): void => {
    set({ fieldErrors: {} });
  },

  clearFieldError: (field: string): void => {
    set((state) => ({
      fieldErrors: {
        ...state.fieldErrors,
        [field]: '',
      },
    }));
  },

  initializeAuth: async (): Promise<void> => {
    const token = localStorage.getItem('authToken');
    if (!token) {
      set({
        isAuthenticated: false,
        user: null,
        loading: false,
        error: null,
        fieldErrors: {},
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
        const profileResponse = await api.get('/auth/profile');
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
        weight: userData.weight,
        height: userData.height,
        age: userData.age,
        gender: userData.gender,
        origin_region: userData.origin_region,
        area_region: userData.area_region,
        daily_calorie_target: userData.daily_calorie_target,
        health_goals: userData.health_goals,
        dietary_preferences: userData.dietary_preferences,
        health_conditions: userData.health_conditions,
        profile_completed: userData.profile_completed,
      };
      
      set({
        isAuthenticated: true,
        user,
        loading: false,
        error: null,
        fieldErrors: {},
      });
    } catch (error) {
      localStorage.removeItem('authToken');
      set({
        isAuthenticated: false,
        user: null,
        loading: false,
        error: null,
        fieldErrors: {},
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