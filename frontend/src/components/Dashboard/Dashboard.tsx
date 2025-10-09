import { useEffect, useState } from 'react';
import { Wifi, WifiOff } from 'lucide-react';
import { Link } from 'react-router-dom';
import useDashboardStore from '../../stores/dashboardStore';
import DashboardSections from './DashboardSections';
import { NotificationContainer, useNotification } from '../Common/NotificationSystem';
import UserMenu from '../Common/UserMenu';

const Dashboard: React.FC = () => {
  const {
    loading
  } = useDashboardStore();

  const { notifications, removeNotification } = useNotification();
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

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

      <header className="bg-gradient-to-r from-emerald-600 via-green-900 to-teal-600 shadow-lg">
        <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-8">
          <div className="flex justify-between items-center py-3 sm:py-4">
            {/* Logo Section */}
            <div className="flex items-center space-x-3">
              <img src="/AffordableMeals.svg" width={30} height={30} alt="" />
              <div>
                <h1 className="text-xl font-bold text-white">Affordable Meals</h1>
                {/* <p className="text-emerald-100 text-sm">Smart Meal Planning</p> */}
              </div>
            </div>
            
            {/* Navigation */}
            <nav className="hidden md:flex items-center space-x-1 bg-white/10 backdrop-blur-sm rounded-xl p-1">
              <Link
                to="/dashboard"
                className="flex items-center space-x-2 px-4 py-2 text-white font-medium rounded-lg bg-white/20 shadow-sm transition-all hover:bg-white/30"
              >
                <div className="w-2 h-2 bg-white rounded-full"></div>
                <span>Dashboard</span>
              </Link>
              
              <Link
                to="/community"
                className="flex items-center space-x-2 px-4 py-2 text-white/90 font-medium rounded-lg transition-all hover:bg-white/20 hover:text-white"
              >
                <div className="w-2 h-2 bg-white/60 rounded-full"></div>
                <span>Community</span>
              </Link>
            </nav>
            
            {/* Mobile menu button and status */}
            <div className="flex items-center space-x-3">
              {isOnline ? (
                <div className="flex items-center space-x-2 text-white/90">
                  <Wifi className="h-4 w-4 text-emerald-200" />
                  <span className="text-sm font-medium hidden sm:block">Online</span>
                </div>
              ) : (
                <div className="flex items-center space-x-2 text-red-200">
                  <WifiOff className="h-4 w-4" />
                  <span className="text-sm font-medium hidden sm:block">Offline</span>
                </div>
              )}

              <UserMenu />
              
              {/* Mobile menu */}
              <div className="md:hidden">
                <button
                  aria-label={mobileNavOpen ? 'Close navigation menu' : 'Open navigation menu'}
                  aria-expanded={mobileNavOpen}
                  onClick={() => setMobileNavOpen(o => !o)}
                  className="p-2 rounded-lg bg-white/10 text-white hover:bg-white/20 transition-colors focus:outline-none focus:ring-2 focus:ring-white/50"
                >
                  {mobileNavOpen ? (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  ) : (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                    </svg>
                  )}
                </button>
              </div>
            </div>
          </div>
          
          {/* Mobile Navigation */}
          {mobileNavOpen && (
            <div className="md:hidden pb-3 animate-in fade-in slide-in-from-top-2 duration-200">
              <nav className="flex flex-col space-y-2" aria-label="Mobile navigation">
                <Link
                  to="/dashboard"
                  onClick={() => setMobileNavOpen(false)}
                  className="flex items-center space-x-3 px-4 py-2 text-white bg-white/20 rounded-lg font-medium"
                >
                  <div className="w-2 h-2 bg-white rounded-full"></div>
                  <span>Dashboard</span>
                </Link>
                <Link
                  to="/community"
                  onClick={() => setMobileNavOpen(false)}
                  className="flex items-center space-x-3 px-4 py-2 text-white/90 hover:bg-white/10 rounded-lg font-medium transition-all"
                >
                  <div className="w-2 h-2 bg-white/60 rounded-full"></div>
                  <span>Community</span>
                </Link>
              </nav>
            </div>
          )}
        </div>
      </header>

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