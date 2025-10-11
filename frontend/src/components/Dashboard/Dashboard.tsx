import { useEffect, useRef } from 'react';
import useDashboardStore from '../../stores/dashboardStore';
import useAuthStore from '../../stores/authStore';
import DashboardSections from './DashboardSections';
import { NotificationContainer, useNotification } from '../Common/NotificationSystem';
import Navbar from '../Common/Navbar';

const Dashboard: React.FC = () => {
  const { loading, resetDashboard } = useDashboardStore();
  const { user, isAuthenticated } = useAuthStore();
  const lastUserIdRef = useRef<string | null>(null);

  const { notifications, removeNotification } = useNotification();

  useEffect(() => {
    const currentUserId = user?.id || null;
    
    if (lastUserIdRef.current !== currentUserId) {
      resetDashboard();
      lastUserIdRef.current = currentUserId;
    }
  }, [user?.id, isAuthenticated]); // Remove resetDashboard dependency

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar 
      title="" 
      />

      <main className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6">
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(4)].map((_, index) => (
              <div key={index} className="bg-white rounded-lg shadow p-6 animate-pulse">
                <div className="h-4 bg-gray-200 rounded w-3/4 mb-4"></div>
                <div className="space-y-2">
                  <div className="h-3 bg-gray-200 rounded"></div>
                  <div className="h-3 bg-gray-200 rounded w-5/6"></div>
                  <div className="h-3 bg-gray-200 rounded w-4/6"></div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <DashboardSections key={user?.id || 'anonymous'} />
        )}      </main>
      
      <NotificationContainer 
        notifications={notifications} 
        onRemove={removeNotification} 
      />
    </div>
  );
};

export default Dashboard;