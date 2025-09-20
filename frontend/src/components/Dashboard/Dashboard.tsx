import { useEffect, useState, useCallback } from 'react';
import { RefreshCw, AlertCircle, Wifi, WifiOff } from 'lucide-react';
import useDashboardStore from '../../stores/dashboardStore';

const Dashboard: React.FC = () => {
  const {
    loading,
    error,
    refreshDashboard,
    clearError,
    shouldRefresh,
    lastRefresh
  } = useDashboardStore();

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

  // Auto-refresh functionality
  const handleRefresh = useCallback(async () => {
    if (isRefreshing || !isOnline) return;
    
    setIsRefreshing(true);
    try {
      await refreshDashboard();
    } finally {
      setIsRefreshing(false);
    }
  }, [refreshDashboard, isRefreshing, isOnline]);

  useEffect(() => {
    if (shouldRefresh() && isOnline) {
      handleRefresh();
    }
  }, [handleRefresh, shouldRefresh, isOnline]);

  // Auto-refresh when user returns to tab
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (!document.hidden && shouldRefresh() && isOnline) {
        handleRefresh();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [handleRefresh, shouldRefresh, isOnline]);

  // Pull-to-refresh for mobile
  useEffect(() => {
    let startY = 0;
    let currentY = 0;
    let isScrolling = false;

    const handleTouchStart = (e: TouchEvent) => {
      if (window.scrollY === 0) {
        startY = e.touches[0].clientY;
        isScrolling = true;
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (!isScrolling || window.scrollY > 0) return;

      currentY = e.touches[0].clientY;
      const distance = Math.max(0, currentY - startY);
      
      if (distance > 0) {
        e.preventDefault();
        setPullToRefreshDistance(Math.min(distance, 100));
        setIsPulling(distance > 60);
      }
    };

    const handleTouchEnd = () => {
      if (isPulling && isOnline) {
        handleRefresh();
      }
      
      setPullToRefreshDistance(0);
      setIsPulling(false);
      isScrolling = false;
    };

    // Only add touch events on mobile devices
    if ('ontouchstart' in window) {
      document.addEventListener('touchstart', handleTouchStart, { passive: false });
      document.addEventListener('touchmove', handleTouchMove, { passive: false });
      document.addEventListener('touchend', handleTouchEnd);
    }

    return () => {
      if ('ontouchstart' in window) {
        document.removeEventListener('touchstart', handleTouchStart);
        document.removeEventListener('touchmove', handleTouchMove);
        document.removeEventListener('touchend', handleTouchEnd);
      }
    };
  }, [isPulling, isOnline, handleRefresh]);


  if (error && !loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-lg shadow-lg p-6 text-center">
          <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">
            Something went wrong
          </h2>
          <p className="text-gray-600 mb-4">{error}</p>
          <div className="space-y-2">
            <button
              onClick={() => {
                clearError();
                handleRefresh();
              }}
              disabled={isRefreshing}
              className="w-full bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 disabled:opacity-50 transition-colors"
            >
              {isRefreshing ? 'Retrying...' : 'Try Again'}
            </button>
            <button
              onClick={clearError}
              className="w-full bg-gray-100 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2 transition-colors"
            >
              Dismiss
            </button>
          </div>
        </div>
      </div>
    );
  }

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

      {/* Offline indicator */}
      {!isOnline && (
        <div className="bg-yellow-500 text-white text-center py-2 px-4">
          <WifiOff className="h-4 w-4 inline-block mr-2" />
          You're offline. Some features may not be available.
        </div>
      )}

      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div>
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
            {[...Array(6)].map((_, index) => (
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
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Today's Meals</h2>
              <p className="text-gray-600">Dashboard sections coming soon...</p>
            </div>
            
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Sustainability Score</h2>
              <p className="text-gray-600">Sustainability tracking coming soon...</p>
            </div>
            
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Recent Activity</h2>
              <p className="text-gray-600">Activity feed coming soon...</p>
            </div>
            
            <div className="bg-white rounded-lg shadow p-6 md:col-span-2 lg:col-span-3">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Sustainability Trend</h2>
              <p className="text-gray-600">Trend chart coming soon...</p>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default Dashboard;