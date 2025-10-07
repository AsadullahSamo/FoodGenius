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
import ExistingRecipesPage from './components/Recipes/ExistingRecipesPage';
import ModerationPanel from './components/Community/ModerationPanel';
import { ToastProvider } from './hooks/useToast';

const AppContent: React.FC = () => {
  const location = useLocation();
  const { initializeAuth, isAuthenticated, initializingAuth } = useAuthStore();

  useEffect(() => {
    initializeAuth();
  }, [initializeAuth]);

  // Show loading screen while initializing auth
  if (initializingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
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
                <CompleteProfile mode="create" />
              ) : (
                <Navigate to="/login" replace />
              )
            } 
          />
          <Route 
            path="/settings/profile" 
            element={
              isAuthenticated ? (
                <CompleteProfile mode="edit" />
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
            path="/community-recipes"
            element={
              isAuthenticated ? (
                <ExistingRecipesPage />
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
