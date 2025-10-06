export interface User {
  id: string;
  name: string;
  email: string;
  createdAt: string;
  weight?: number;
  height?: number;
  age?: number;
  gender?: 'male' | 'female' | 'other';
  origin_region?: string;
  area_region?: string;
  daily_calorie_target?: number;
  dietary_preferences?: string[];
  health_conditions?: string[];
  profile_completed?: boolean;
  sustainability_goal?: number;
  currency?: string;
}

export interface LoginData {
  email: string;
  password: string;
}

export interface RegisterData extends LoginData {
  name: string;
}

export interface AuthState {
  isAuthenticated: boolean;
  user: User | null;
  loading: boolean;
  initializingAuth: boolean;
  error: string | null;
  fieldErrors: { [field: string]: string };
}

export interface AuthStore extends AuthState {
  login: (credentials: LoginData) => Promise<void>;
  register: (userData: RegisterData) => Promise<void>;
  logout: () => void;
  clearError: () => void;
  clearFieldError: (field: string) => void;
  initializeAuth: () => Promise<void>;
  updateUser: (partial: Partial<User>) => void;
}

export interface AuthApiResponse {
  success: boolean;
  message: string;
  data: {
    user: User;
    token: string;
  };
}

export interface ApiErrorResponse {
  success: false;
  message: string;
  errors?: {
    [field: string]: string;
  };
}

export interface ApiSuccessResponse<T = any> {
  success: true;
  message: string;
  data: T;
}