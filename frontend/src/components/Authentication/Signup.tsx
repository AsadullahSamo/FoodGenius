import { useState, useEffect, ChangeEvent, FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Leaf, Utensils } from 'lucide-react';
import useAuthStore from '../../stores/authStore';
import type { RegisterData } from '../../types/auth';

interface SignupFormData extends RegisterData {
  confirmPassword: string;
}

const Signup: React.FC = () => {
  const navigate = useNavigate();
  const { register, loading, error, fieldErrors, clearError, clearFieldError, isAuthenticated } = useAuthStore();
  
  const [formData, setFormData] = useState<SignupFormData>({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  
  const [formErrors, setFormErrors] = useState<{[field: string]: string}>({});
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState<boolean>(false);

  // Only redirect if already authenticated and profile is complete
  useEffect(() => {
    // Check if this is a page visit (not during signup flow)
    const { user } = useAuthStore.getState();
    if (isAuthenticated && user?.profile_completed) {
      navigate('/dashboard');
    }
  }, []);

  // Clear errors when component mounts
  useEffect(() => {
    clearError();
  }, [clearError]);

  const validateEmail = (email: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const validatePassword = (password: string): boolean => {
    return password.length >= 8;
  };

  {/* Form Credentials Validation */}
  const validateForm = (): boolean => {
    const errors: {[field: string]: string} = {};

    if (!formData.name.trim()) {
      errors.name = 'Name is required';
    }

    if (!formData.email.trim()) {
      errors.email = 'Email is required';
    } else if (!validateEmail(formData.email)) {
      errors.email = 'Please enter a valid email address';
    }

    if (!formData.password) {
      errors.password = 'Password is required';
    } else if (!validatePassword(formData.password)) {
      errors.password = 'Password must be at least 8 characters long';
    }

    if (!formData.confirmPassword) {
      errors.confirmPassword = 'Please confirm your password';
    } else if (formData.password !== formData.confirmPassword) {
      errors.confirmPassword = 'Passwords do not match';
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleInputChange = (e: ChangeEvent<HTMLInputElement>): void => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));

    // Clear field-specific error when user starts typing
    if (formErrors[name]) {
      setFormErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
    // Clear backend field error when user starts typing
    if (fieldErrors[name]) {
      clearFieldError(name);
    }

    // Clear password errors if password changes and they match
    if (name === 'password' && formData.confirmPassword && value === formData.confirmPassword) {
      setFormErrors(prev => ({
        ...prev,
        confirmPassword: ''
      }));
    }

    if (name === 'confirmPassword' && formData.password && value === formData.password) {
      setFormErrors(prev => ({
        ...prev,
        confirmPassword: ''
      }));
    }
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    try {
      await register({
        name: formData.name,
        email: formData.email,
        password: formData.password,
      });
      // After successful register, if profile isn't completed, send user to complete-profile flow.
      // The auth store's initializeAuth will run (App does this), but we can redirect here as well.
      const token = localStorage.getItem('authToken');
      if (token) {
        // optimistic redirect to complete-profile — backend will mark profileCompleted once they PATCH /auth/profile
        navigate('/complete-profile', { replace: true });
      }
    } catch (err) {
      // Error is handled by the store
      console.error('Registration failed:', err);
    }
  };

  const togglePasswordVisibility = (): void => {
    setShowPassword(!showPassword);
  };

  const toggleConfirmPasswordVisibility = (): void => {
    setShowConfirmPassword(!showConfirmPassword);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-emerald-100 to-orange-100 relative overflow-hidden">
      <div className="absolute inset-0 opacity-5 hidden md:block" aria-hidden="true">
        <div className="absolute top-12 left-12 xl:top-16 xl:left-16 transform rotate-15">
          <Utensils className="h-10 w-10 lg:h-14 lg:w-14 text-green-600" aria-hidden="true" />
        </div>
        <div className="absolute top-24 right-8 xl:top-40 xl:right-12 transform -rotate-20">
          <Leaf className="h-12 w-12 lg:h-16 lg:w-16 text-green-500" aria-hidden="true" />
        </div>
        
        <div className="absolute bottom-24 left-8 xl:bottom-40 xl:left-12 transform rotate-30">
          <Utensils className="h-12 w-12 lg:h-16 lg:w-16 text-green-400" aria-hidden="true" />
        </div>
        <div className="absolute bottom-12 right-12 xl:bottom-16 xl:right-20 transform -rotate-60">
          <Leaf className="h-8 w-8 lg:h-12 lg:w-12 text-green-600" aria-hidden="true" />
        </div>
        
        <div className="absolute top-1/3 left-4 xl:left-1/3 transform rotate-75">
          <Utensils className="h-6 w-6 lg:h-10 lg:w-10 text-green-300" aria-hidden="true" />
        </div>
        <div className="absolute top-2/3 right-4 xl:right-1/4 transform -rotate-45">
          <Leaf className="h-4 w-4 lg:h-8 lg:w-8 text-green-500" aria-hidden="true" />
        </div>
      </div>
      
      {/* Minimal mobile background - very subtle */}
      <div className="absolute inset-0 opacity-3 md:hidden" aria-hidden="true">
        <div className="absolute top-4 left-4 transform rotate-15">
          <Utensils className="h-6 w-6 text-green-600" aria-hidden="true" />
        </div>
        <div className="absolute bottom-4 right-4 transform -rotate-60">
          <Leaf className="h-6 w-6 text-green-600" aria-hidden="true" />
        </div>
      </div>
      
      <div className="flex flex-col items-center pt-8 pb-4">
        <img 
          src="/src/assets/AffordableMeals.svg" 
          alt="AffordableMeals" 
          className="h-40 w-40 mb-4 -mt-8"
        />
      </div>
      
      <div className="flex items-center justify-center px-2 sm:px-6 lg:px-8 mb-4 -mt-6 md:-mt-12 lg:-mt-16">
        <div className="max-w-md w-full space-y-8 relative z-10">
        <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-2xl shadow-green-900/50 p-8 border border-green-100/50">
          {/* Header with decorative elements */}
          <div className="text-center mb-8">
            <div className="flex items-center justify-center mb-4">
              <div className="flex items-center space-x-2">
                <Utensils className="h-6 w-6 text-green-600 mr-2" aria-hidden="true" />
                <h1 className="text-2xl font-bold text-green-900">
                  Create your account
                </h1>
                <Leaf className="h-6 w-6 text-green-600 ml-3" aria-hidden="true" />
              </div>
            </div>
            <p className="text-sm text-neutral-600 leading-relaxed">
              Join AffordableMeals for personalized meal planning
            </p>
            {/* Visual hierarchy separator - decorative only */}
            <div className="mt-4 flex items-center justify-center" aria-hidden="true">
              <div className="h-px bg-gradient-to-r from-transparent via-green-200 to-transparent w-32"></div>
            </div>
          </div>
          
          <form className="space-y-6" onSubmit={handleSubmit} noValidate aria-label="Create account form">
          <div className="space-y-4">
            <div className="group">
              <label htmlFor="name" className="sr-only">
                Full name
              </label>
              <input
                id="name"
                name="name"
                type="text"
                autoComplete="name"
                required
                value={formData.name}
                onChange={handleInputChange}
                className={`appearance-none relative block w-full px-5 py-3 border-2 ${
                  formErrors.name || fieldErrors.name
                    ? 'border-red-300 bg-red-50/50 focus:border-red-500 focus:ring-red-500/20' 
                    : 'border-green-200 bg-green-50/30 hover:border-green-300 focus:border-green-500 focus:ring-green-500/20'
                } placeholder-neutral-500 text-gray-900 rounded-lg focus:outline-none focus:ring-4 transition-all duration-300 ease-in-out transform hover:scale-[1.01] focus:scale-[1.01] sm:text-sm`}
                placeholder="Full name"
                aria-invalid={formErrors.name || fieldErrors.name ? 'true' : 'false'}
                aria-describedby={formErrors.name || fieldErrors.name ? 'name-error' : undefined}
              />
              {(formErrors.name || fieldErrors.name) && (
                <p id="name-error" className="mt-2 text-sm text-red-600 animate-fade-in-down" role="alert">
                  <span className="inline-flex items-center">
                    <svg className="w-4 h-4 mr-1 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                    </svg>
                    {formErrors.name || fieldErrors.name}
                  </span>
                </p>
              )}
            </div>

            <div className="group">
              <label htmlFor="email" className="sr-only">
                Email address
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={formData.email}
                onChange={handleInputChange}
                className={`appearance-none relative block w-full px-5 py-3 border-2 ${
                  formErrors.email || fieldErrors.email
                    ? 'border-red-300 bg-red-50/50 focus:border-red-500 focus:ring-red-500/20' 
                    : 'border-green-200 bg-green-50/30 hover:border-green-300 focus:border-green-500 focus:ring-green-500/20'
                } placeholder-neutral-500 text-gray-900 rounded-lg focus:outline-none focus:ring-4 transition-all duration-300 ease-in-out transform hover:scale-[1.01] focus:scale-[1.01] sm:text-sm`}
                placeholder="Email address"
                aria-invalid={formErrors.email || fieldErrors.email ? 'true' : 'false'}
                aria-describedby={formErrors.email || fieldErrors.email ? 'email-error' : undefined}
              />
              {(formErrors.email || fieldErrors.email) && (
                <p id="email-error" className="mt-2 text-sm text-red-600 animate-fade-in-down" role="alert">
                  <span className="inline-flex items-center">
                    <svg className="w-4 h-4 mr-1 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                    </svg>
                    {formErrors.email || fieldErrors.email}
                  </span>
                </p>
              )}
            </div>

            <div className="group">
              <label htmlFor="password" className="sr-only">
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  value={formData.password}
                  onChange={handleInputChange}
                  className={`appearance-none relative block w-full px-5 pr-12 py-3 border-2 ${
                    formErrors.password || fieldErrors.password
                      ? 'border-red-300 bg-red-50/50 focus:border-red-500 focus:ring-red-500/20' 
                      : 'border-green-200 bg-green-50/30 hover:border-green-300 focus:border-green-500 focus:ring-green-500/20'
                  } placeholder-neutral-500 text-gray-900 rounded-lg focus:outline-none focus:ring-4 transition-all duration-300 ease-in-out transform hover:scale-[1.01] focus:scale-[1.01] sm:text-sm`}
                  placeholder="Password"
                  aria-invalid={formErrors.password || fieldErrors.password ? 'true' : 'false'}
                  aria-describedby={formErrors.password || fieldErrors.password ? 'password-error' : undefined}
                />
                <button
                  type="button"
                  className="absolute inset-y-0 right-0 pr-3 flex items-center z-10 hover:bg-green-100/50 rounded-r-lg transition-all duration-200 ease-in-out transform hover:scale-110 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-1"
                  onClick={togglePasswordVisibility}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                  tabIndex={0}
                >
                  {showPassword ? (
                    <EyeOff className="h-5 w-5 text-neutral-500 hover:text-green-600 transition-colors duration-200" aria-hidden="true" />
                  ) : (
                    <Eye className="h-5 w-5 text-neutral-500 hover:text-green-600 transition-colors duration-200" aria-hidden="true" />
                  )}
                </button>
              </div>
              {(formErrors.password || fieldErrors.password) && (
                <p id="password-error" className="mt-2 text-sm text-red-600 animate-fade-in-down" role="alert">
                  <span className="inline-flex items-center">
                    <svg className="w-4 h-4 mr-1 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                    </svg>
                    {formErrors.password || fieldErrors.password}
                  </span>
                </p>
              )}
            </div>

            <div className="group">
              <label htmlFor="confirmPassword" className="sr-only">
                Confirm password
              </label>
              <div className="relative">
                <input
                  id="confirmPassword"
                  name="confirmPassword"
                  type={showConfirmPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  value={formData.confirmPassword}
                  onChange={handleInputChange}
                  className={`appearance-none relative block w-full px-5 pr-12 py-3 border-2 ${
                    formErrors.confirmPassword 
                      ? 'border-red-300 bg-red-50/50 focus:border-red-500 focus:ring-red-500/20' 
                      : 'border-green-200 bg-green-50/30 hover:border-green-300 focus:border-green-500 focus:ring-green-500/20'
                  } placeholder-neutral-500 text-gray-900 rounded-lg focus:outline-none focus:ring-4 transition-all duration-300 ease-in-out transform hover:scale-[1.01] focus:scale-[1.01] sm:text-sm`}
                  placeholder="Confirm password"
                  aria-invalid={formErrors.confirmPassword ? 'true' : 'false'}
                  aria-describedby={formErrors.confirmPassword ? 'confirm-password-error' : undefined}
                />
                <button
                  type="button"
                  className="absolute inset-y-0 right-0 pr-3 flex items-center z-10 hover:bg-green-100/50 rounded-r-lg transition-all duration-200 ease-in-out transform hover:scale-110 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-1"
                  onClick={toggleConfirmPasswordVisibility}
                  aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                  aria-pressed={showConfirmPassword}
                  tabIndex={0}
                >
                  {showConfirmPassword ? (
                    <EyeOff className="h-5 w-5 text-neutral-500 hover:text-green-600 transition-colors duration-200" aria-hidden="true" />
                  ) : (
                    <Eye className="h-5 w-5 text-neutral-500 hover:text-green-600 transition-colors duration-200" aria-hidden="true" />
                  )}
                </button>
              </div>
              {formErrors.confirmPassword && (
                <p id="confirm-password-error" className="mt-2 text-sm text-red-600 animate-fade-in-down" role="alert">
                  <span className="inline-flex items-center">
                    <svg className="w-4 h-4 mr-1 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                    </svg>
                    {formErrors.confirmPassword}
                  </span>
                </p>
              )}
            </div>
          </div>

          {/* Forgot Password Link */}
          <div className="text-center">
            <Link
              to="/forgot-password"
              className="text-sm text-green-600 hover:text-green-500 hover:underline focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 rounded-sm transition-all duration-200 ease-in-out hover:scale-105"
            >
              Forgot your password?
            </Link>
          </div>

          {/* Global Error Message */}
          {error && (
            <div id="global-error" className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg" role="alert">
              <p className="text-sm text-red-600">
                <span className="inline-flex items-center">
                  <svg className="w-4 h-4 mr-2 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                  </svg>
                  {error}
                </span>
              </p>
            </div>
          )}

          {/* Submit Button */}
          <div>
            <button
              type="submit"
              disabled={loading}
              className="group relative w-full flex justify-center py-3 px-4 border border-transparent text-sm font-medium rounded-lg text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-4 focus:ring-green-500/20 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 ease-in-out transform hover:scale-[1.02] hover:shadow-lg active:scale-[0.98]"
              aria-describedby={error ? 'global-error' : undefined}
            >
              {loading ? (
                <div className="flex items-center">
                  <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" aria-hidden="true">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  <span aria-live="polite">Creating account...</span>
                </div>
              ) : (
                'Create account'
              )}
            </button>
          </div>

          {/* Login Link */}
          <div className="text-center">
            <p className="text-sm text-neutral-600">
              Already have an account?{' '}
              <Link
                to="/login"
                className="font-medium text-green-600 hover:text-green-500 hover:underline focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 rounded-sm transition-all duration-200 ease-in-out hover:scale-105"
              >
                Login
              </Link>
            </p>
          </div>
          </form>
        </div>
      </div>
      </div>
    </div>
  );
};

export default Signup;