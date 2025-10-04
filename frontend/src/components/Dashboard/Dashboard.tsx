import { useEffect, useState } from 'react';
import { Wifi, WifiOff } from 'lucide-react';
import { Link } from 'react-router-dom';
import useDashboardStore from '../../stores/dashboardStore';
import DashboardSections from './DashboardSections';
import { NotificationContainer, useNotification } from '../Common/NotificationSystem';

const Dashboard: React.FC = () => {
  const {
    loading
  } = useDashboardStore();

  const { notifications, removeNotification } = useNotification();
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);






  return (
    <div className="min-h-screen bg-gray-50">

      {!isOnline && (
        <div className="bg-yellow-500 text-white text-center py-2 px-4">
          <WifiOff className="h-4 w-4 inline-block mr-2" />
          You're offline. Some features may not be available.
        </div>
      )}

      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center space-x-3">
              <img 
                src="/src/assets/AffordableMeals.svg" 
                alt="AffordableMeals" 
                className="h-24 w-auto"
              />
            </div>
            
            <div className="flex items-center space-x-4">
              <div className="text-center">
                <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
              </div>
              
              <nav className="flex items-center space-x-3">
                <Link
                  to="/existing-recipes"
                  className="flex items-center space-x-2 px-4 py-2 text-green-700 bg-green-50 border border-green-200 rounded-lg hover:bg-green-100 transition-colors"
                >
                  <span className="text-sm font-medium">My Recipes</span>
                </Link>
                
                <Link
                  to="/community"
                  className="flex items-center space-x-2 px-4 py-2 text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 transition-colors"
                >
                  <span className="text-sm font-medium">Community</span>
                </Link>
              </nav>
            </div>
            
            <div className="flex items-center space-x-2">
              {isOnline && (
                <Wifi className="h-4 w-4 text-green-500" aria-label="Online" />
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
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
          <DashboardSections />
        )}      </main>
      
      <NotificationContainer 
        notifications={notifications} 
        onRemove={removeNotification} 
      />
    </div>
  );
};

export default Dashboard;