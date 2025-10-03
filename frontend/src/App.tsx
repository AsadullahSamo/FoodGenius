import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import Login from './components/Authentication/Login';
import Signup from './components/Authentication/Signup';
import CompleteProfile from './components/Authentication/CompleteProfile';
import Dashboard from './components/Dashboard/Dashboard';
import Onboarding from './components/Onboarding/Onboarding';
import useAuthStore from './stores/authStore';
import CommunityPage from './components/Community/CommunityPage';
import AchievementsPage from './components/Community/AchievementsPage';
import RecipeDetailPage from './components/Recipes/RecipeDetailPage';
import ModerationPanel from './components/Community/ModerationPanel';
import { ToastProvider } from './hooks/useToast';

const AppContent: React.FC = () => {
  const location = useLocation();
  const { initializeAuth, isAuthenticated, loading, error, clearError } = useAuthStore();

  useEffect(() => {
    initializeAuth();
  }, [initializeAuth]);

  // Show loading screen while initializing auth
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  // Show error screen if auth initialization failed
  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="max-w-md w-full bg-white rounded-lg shadow-lg p-8 text-center">
          <div className="text-red-600 mb-4">
            <svg className="w-12 h-12 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.732-.833-2.464 0L4.35 16.5c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
          </div>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Authentication Error</h2>
          <p className="text-gray-600 mb-6">{error}</p>
          <button
            onClick={() => {
              clearError();
              window.location.href = '/login';
            }}
            className="bg-green-600 hover:bg-green-700 text-white font-medium py-2 px-4 rounded-lg transition-colors"
          >
            Go to Login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="App" role="application">
      <Routes location={location} key={location.pathname}>
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route 
            path="/dashboard" 
            element={
              isAuthenticated ? (
                <Dashboard />
              ) : (
                <Navigate to="/login" replace />
              )
            } 
          />
          <Route path="/onboarding" element={<Onboarding />} />
          <Route 
            path="/complete-profile" 
            element={
              isAuthenticated ? (
                <CompleteProfile />
              ) : (
                <Navigate to="/login" replace />
              )
            } 
          />
          <Route 
            path="/forgot-password" 
            element={
              <div className="min-h-screen flex items-center justify-center bg-gray-50">
                <div className="text-center">
                  <h1 className="text-2xl font-bold text-gray-900 mb-4">Forgot Password</h1>
                  <p className="text-gray-600">Password reset functionality coming soon...</p>
                </div>
              </div>
            } 
          />
          <Route 
            path="/meal-planning" 
            element={
              isAuthenticated ? (
                <div className="min-h-screen flex items-center justify-center bg-gray-50">
                  <div className="text-center">
                    <h1 className="text-3xl font-bold text-gray-900 mb-4">Meal Planning</h1>
                    <p className="text-gray-600">Quick meal planning interface coming soon...</p>
                    <p className="text-sm text-gray-500 mt-4">This will be implemented in Task 7: QuickPlanningModal</p>
                  </div>
                </div>
              ) : (
                <Navigate to="/login" replace />
              )
            } 
          />
          <Route 
            path="/community"
            element={
              isAuthenticated ? (
                <CommunityPage />
              ) : (
                <Navigate to="/login" replace />
              )
            }
          />
          <Route 
            path="/achievements"
            element={
              isAuthenticated ? (
                <AchievementsPage />
              ) : (
                <Navigate to="/login" replace />
              )
            }
          />
          <Route 
            path="/recipes/:id"
            element={
              isAuthenticated ? (
                <RecipeDetailPage />
              ) : (
                <Navigate to="/login" replace />
              )
            }
          />
          <Route 
            path="/admin/moderation"
            element={
              isAuthenticated ? (
                <ModerationPanel />
              ) : (
                <Navigate to="/login" replace />
              )
            }
          />
          <Route 
            path="/" 
            element={
              (() => {
                const seen = typeof window !== 'undefined' && localStorage.getItem('seenOnboarding') === '1';
                if (!seen) return <Navigate to="/onboarding" replace />;
                return isAuthenticated ? (
                  <Navigate to="/dashboard" replace />
                ) : (
                  <Navigate to="/login" replace />
                );
              })()
            } 
          />
        </Routes>
    </div>
  );
};

const App: React.FC = () => {
  return (
    <Router>
      <ToastProvider>
        <AppContent />
      </ToastProvider>
    </Router>
  );
};

export default App;
