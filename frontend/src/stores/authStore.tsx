import { create } from 'zustand';
import axios, { AxiosError } from 'axios';
import type { AuthStore, RegisterData, User } from '../types/auth';

interface ApiError {
  message: string;
}

const useAuthStore = create<AuthStore>((set) => ({
  // State
  isAuthenticated: false,
  user: null,
  loading: false,
  error: null,

  // Actions
  login: async (email: string, _password: string): Promise<void> => {
    set({ loading: true, error: null });

    try {
      // TODO: Temporary mock login - replace with actual backend endpoint
      await new Promise(resolve => setTimeout(resolve, 1000)); // Simulate API call

      // Mock successful response
      const mockUser: User = {
        id: '1',
        name: 'Test User',
        email: email,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      const mockToken = 'mock-jwt-token';

      localStorage.setItem('authToken', mockToken);

      set({
        isAuthenticated: true,
        user: mockUser,
        loading: false,
        error: null,
      });

      /* TODO: Enable this when backend is ready
      const response = await axios.post<AuthResponse>('/api/auth/login', {
        email,
        password,
      });
      
      const { user, token } = response.data;
      localStorage.setItem('authToken', token);
      
      set({
        isAuthenticated: true,
        user,
        loading: false,
        error: null,
      });
      */
    } catch (error) {
      const axiosError = error as AxiosError<ApiError>;
      const errorMessage = axiosError.response?.data?.message || 'Login failed. Please try again.';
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
      // TODO: Temporary mock registration - replace with actual backend endpoint
      await new Promise(resolve => setTimeout(resolve, 1000)); // Simulate API call

      // Mock successful response
      const mockUser: User = {
        id: '1',
        name: userData.name,
        email: userData.email,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      const mockToken = 'mock-jwt-token';

      localStorage.setItem('authToken', mockToken);

      set({
        isAuthenticated: true,
        user: mockUser,
        loading: false,
        error: null,
      });

      /* TODO: Enable this when backend is ready
      const response = await axios.post<AuthResponse>('/api/auth/register', {
        name: userData.name,
        email: userData.email,
        password: userData.password,
      });
      
      const { user, token } = response.data;
      localStorage.setItem('authToken', token);
      
      set({
        isAuthenticated: true,
        user,
        loading: false,
        error: null,
      });
      */
    } catch (error) {
      const axiosError = error as AxiosError<ApiError>;
      const errorMessage = axiosError.response?.data?.message || 'Registration failed. Please try again.';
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
    // TODO: Call backend logout endpoint if needed
    // await axios.post('/api/auth/logout');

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

  // Initialize authentication state from stored token
  initializeAuth: async (): Promise<void> => {
    // TODO: Temporarily disable token validation until backend is ready
    // Clear any existing tokens to ensure clean state
    localStorage.removeItem('authToken');
    set({
      isAuthenticated: false,
      user: null,
      loading: false,
      error: null,
    });

    /* TODO: Enable this when backend is ready
    const token = localStorage.getItem('authToken');
    if (!token) return;

    try {
      const response = await axios.get<{ user: User }>('/api/auth/me', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      
      set({
        isAuthenticated: true,
        user: response.data.user,
        loading: false,
        error: null,
      });
    } catch (error) {
      localStorage.removeItem('authToken');
      set({
        isAuthenticated: false,
        user: null,
        loading: false,
        error: null,
      });
    }
    */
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
      // Token expired or invalid, logout user
      const { logout } = useAuthStore.getState();
      logout();
    }
    return Promise.reject(error);
  }
);

export default useAuthStore;