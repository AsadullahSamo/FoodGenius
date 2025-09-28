import { useEffect, useState, useCallback } from 'react';
import { RefreshCw, Wifi, WifiOff } from 'lucide-react';
import useDashboardStore from '../../stores/dashboardStore';
import DashboardSections from './DashboardSections';
import { NotificationContainer, useNotification } from '../Common/NotificationSystem';

const Dashboard: React.FC = () => {
  const {
    loading,
    refreshDashboard,
    shouldRefresh,
    lastRefresh
  } = useDashboardStore();

  const { notifications, removeNotification, success, error } = useNotification();
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [pullToRefreshDistance, setPullToRefreshDistance] = useState(0);
  const [isPulling, setIsPulling] = useState(false);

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

  const handleRefresh = useCallback(async () => {
    if (isRefreshing || !isOnline) return;
    setIsRefreshing(true);
    try {
      await refreshDashboard();
      success('Dashboard refreshed successfully');
    } catch {
      error('Failed to refresh dashboard');
    } finally {
      setIsRefreshing(false);
    }
  }, [refreshDashboard, isRefreshing, isOnline, success, error]);

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (!document.hidden && shouldRefresh() && isOnline) 
          handleRefresh();
    };

    if (shouldRefresh() && isOnline) 
        handleRefresh();
    
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [handleRefresh, shouldRefresh, isOnline]);

  useEffect(() => {
    if (!('ontouchstart' in window)) return;

    let startY = 0;
    let isScrolling = false;

    const handleTouchStart = (e: TouchEvent) => {
      if (window.scrollY === 0) {
        startY = e.touches[0].clientY;
        isScrolling = true;
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (!isScrolling || window.scrollY > 0) return;
      const distance = Math.max(0, e.touches[0].clientY - startY);
      if (distance > 0) {
        e.preventDefault();
        setPullToRefreshDistance(Math.min(distance, 100));
        setIsPulling(distance > 60);
      }
    };

    const handleTouchEnd = () => {
      if (isPulling && isOnline) 
          handleRefresh();
      setPullToRefreshDistance(0);
      setIsPulling(false);
      isScrolling = false;
    };

    document.addEventListener('touchstart', handleTouchStart, { passive: false });
    document.addEventListener('touchmove', handleTouchMove, { passive: false });
    document.addEventListener('touchend', handleTouchEnd);

    return () => {
      document.removeEventListener('touchstart', handleTouchStart);
      document.removeEventListener('touchmove', handleTouchMove);
      document.removeEventListener('touchend', handleTouchEnd);
    };
  }, [isPulling, isOnline, handleRefresh]);




  return (
    <div className="min-h-screen bg-gray-50">
      {pullToRefreshDistance > 0 && (
        <div 
          className="fixed top-0 left-0 right-0 z-50 bg-green-600 text-white text-center py-2 transition-transform duration-200"
          style={{ 
            transform: `translateY(${Math.min(pullToRefreshDistance - 60, 0)}px)`,
            opacity: pullToRefreshDistance / 60 
          }}
        >
          <RefreshCw className={`h-5 w-5 inline-block mr-2 ${isPulling ? 'animate-spin' : ''}`} />
          {isPulling ? 'Release to refresh' : 'Pull to refresh'}
        </div>
      )}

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
            
            <div className="text-center">
              <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
              {lastRefresh && (
                <p className="text-sm text-gray-500">
                  Last updated: {lastRefresh.toLocaleTimeString()}
                </p>
              )}
            </div>
            
            <div className="flex items-center space-x-2">
              {isOnline && (
                <Wifi className="h-4 w-4 text-green-500" aria-label="Online" />
              )}
              <button
                onClick={handleRefresh}
                disabled={isRefreshing || !isOnline}
                className="inline-flex items-center px-3 py-2 border border-gray-300 shadow-sm text-sm leading-4 font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                aria-label="Refresh dashboard"
              >
                <RefreshCw className={`h-4 w-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
                {isRefreshing ? 'Refreshing...' : 'Refresh'}
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {loading && !lastRefresh ? (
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