import { create } from 'zustand';
import axios, { AxiosError } from 'axios';
import api from '../services/api';
import type { AuthStore, RegisterData, AuthApiResponse, ApiErrorResponse, LoginData } from '../types/auth';

const useAuthStore = create<AuthStore>((set, get) => ({
  // State
  isAuthenticated: false,
  user: null,
  loading: false,
  initializingAuth: true,
  error: null,
  fieldErrors: {},

  // Actions
  login: async (credentials: LoginData): Promise<void> => {
    set({ loading: true, error: null, fieldErrors: {} });

    try {
      const response = await api.post<AuthApiResponse>('/auth/login', credentials);
      
      const { token } = response.data.data;
      localStorage.setItem('authToken', token);
      
      // Fetch full profile to ensure profile_completed is accurate for redirects
      const profileResponse = await api.get('/auth/profile');
      const userData = profileResponse.data.data;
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
        dietary_preferences: userData.dietary_preferences,
        health_conditions: userData.health_conditions,
        sustainability_goal: userData.sustainability_goal,
        profile_completed: userData.profile_completed,
        currency: userData.currency || 'USD',
      };
      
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
      
      if (axiosError.response?.status === 400 && axiosError.response.data?.errors) {
        fieldErrors = axiosError.response.data.errors;
      } else if (axiosError.response?.status === 401) {
        const message = axiosError.response.data?.message || 'Invalid email or password';
        if (message.toLowerCase().includes('email') || message.toLowerCase().includes('account')) {
          fieldErrors = { email: message };
        } else if (message.toLowerCase().includes('password')) {
          fieldErrors = { password: message };
        } else {
          fieldErrors = { 
            email: message,
            password: message 
          };
        }
      } else {
        const message = axiosError.response?.data?.message || 'Login failed. Please try again.';
        fieldErrors = { 
          email: message,
          password: message 
        };
      }
      
      set({
        isAuthenticated: false,
        user: null,
        loading: false,
        error: null,
        fieldErrors,
      });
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
      
      const { token } = response.data.data;
      localStorage.setItem('authToken', token);
      
      // Fetch full profile after registration to ensure correct redirect state
      const profileResponse = await api.get('/auth/profile');
      const profile = profileResponse.data.data;
      const user = {
        id: profile.id,
        name: profile.name || '',
        email: profile.email,
        createdAt: profile.createdAt || '',
        weight: profile.weight,
        height: profile.height,
        age: profile.age,
        gender: profile.gender,
        origin_region: profile.origin_region,
        area_region: profile.area_region,
        daily_calorie_target: profile.daily_calorie_target,
        dietary_preferences: profile.dietary_preferences,
        health_conditions: profile.health_conditions,
        sustainability_goal: profile.sustainability_goal,
        profile_completed: profile.profile_completed,
        currency: profile.currency || 'USD',
      };
      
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
            const message = backendMessage || 'Registration failed. Please try again.';
            fieldErrors = { 
              email: message,
              password: message 
            };
          }
        }
      } else {
        const message = axiosError.response?.data?.message || 'Registration failed. Please try again.';
        fieldErrors = { 
          email: message,
          password: message 
        };
      }
      
      set({
        isAuthenticated: false,
        user: null,
        loading: false,
        error: null,
        fieldErrors,
      });
    }
  },

  logout: (): void => {
    localStorage.removeItem('authToken');
    
    if (typeof window !== 'undefined' && 'caches' in window) {
      caches.keys().then(names => {
        names.forEach(name => {
          caches.delete(name);
        });
      }).catch(() => {
      });
    }
    
    set({
      isAuthenticated: false,
      user: null,
      loading: false,
      error: null,
      fieldErrors: {},
    });
  },

  clearError: (): void => {
    set({ error: null, fieldErrors: {} });
  },

  clearFieldError: (field: string): void => {
    set((state) => ({
      fieldErrors: {
        ...state.fieldErrors,
        [field]: '',
      },
    }));
  },

  updateUser: (partial: Partial<import('../types/auth').User>): void => {
    const current = get().user;
    if (!current) return;
    set({ user: { ...current, ...partial } });
  },

  initializeAuth: async (): Promise<void> => {
    const token = localStorage.getItem('authToken');
    if (!token) {
      set({
        isAuthenticated: false,
        user: null,
        loading: false,
        initializingAuth: false,
        error: null,
        fieldErrors: {},
      });
      return;
    }

    set({ initializingAuth: true });

    try {
      // Validate token with backend
      await api.get('/meal-plans');
      
      // Get user profile data - if this fails, show proper error
      const profileResponse = await api.get('/auth/profile');
      const userData = profileResponse.data.data;
      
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
        dietary_preferences: userData.dietary_preferences,
        health_conditions: userData.health_conditions,
        sustainability_goal: userData.sustainability_goal,
        profile_completed: userData.profile_completed,
        currency: userData.currency || 'USD',
      };
      
      set({
        isAuthenticated: true,
        user,
        loading: false,
        initializingAuth: false,
        error: null,
        fieldErrors: {},
      });
    } catch (error) {
      localStorage.removeItem('authToken');
      const axiosError = error as AxiosError<ApiErrorResponse>;
      const errorMessage = axiosError.response?.data?.message || 'Failed to load user profile. Please try logging in again.';
      
      set({
        isAuthenticated: false,
        user: null,
        loading: false,
        initializingAuth: false,
        error: errorMessage,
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
    const status = error.response?.status;
    const message = (error.response?.data as any)?.message?.toString().toLowerCase?.() || '';
    if (
      status === 401 && (
        message.includes('missing authorization token') ||
        message.includes('invalid or expired token')
      )
    ) {
      localStorage.removeItem('authToken');
    }
    return Promise.reject(error);
  }
);

export default useAuthStore;