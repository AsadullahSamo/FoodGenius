import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useEffect } from 'react';
import Login from './components/Authentication/Login';
import Signup from './components/Authentication/Signup';
import CompleteProfile from './components/Authentication/CompleteProfile';
import Dashboard from './components/Dashboard/Dashboard';
import Onboarding from './components/Onboarding/Onboarding';
import useAuthStore from './stores/authStore';

const App: React.FC = () => {
  const { initializeAuth, isAuthenticated } = useAuthStore();

  useEffect(() => {
    initializeAuth();
  }, [initializeAuth]);

  return (
    <Router>
      <div className="App">
        <Routes>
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
          <Route path="/complete-profile" element={<CompleteProfile />} />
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
    </Router>
  );
};

export default App;