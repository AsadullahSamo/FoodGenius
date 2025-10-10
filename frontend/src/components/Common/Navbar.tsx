import { useEffect, useState } from 'react';
import { Wifi, WifiOff, Menu, X, LayoutDashboard, Users } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import UserMenu from './UserMenu';

interface SharedNavbarProps {
  showBackButton?: boolean;
  title?: string;
  subtitle?: string;
}

const Navbar: React.FC<SharedNavbarProps> = ({ 
  showBackButton = false, 
  title, 
  subtitle 
}) => {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const location = useLocation();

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

  const getActiveRoute = () => {
    if (location.pathname.includes('/community')) return 'community';
    if (location.pathname.includes('/dashboard')) return 'dashboard';
    return '';
  };

  const activeRoute = getActiveRoute();

  return (
    <>
      {/* Offline Banner */}
      {!isOnline && (
        <div className="bg-amber-500 text-white text-center py-2 px-4 text-sm font-medium">
          <WifiOff className="h-4 w-4 inline-block mr-2" />
          You're offline. Some features may not be available.
        </div>
      )}

      <header className="bg-gradient-to-r from-gray-50 to-white border-b border-gray-200 sticky top-0 z-40 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-3" style={{ minHeight: '72px' }}>
            
            {/* Logo and Title Section */}
            <div className="flex items-center space-x-4">
              {showBackButton && (
                <Link
                  to="/dashboard"
                  className="flex items-center space-x-2 px-3 py-2 text-gray-600 hover:text-gray-900 hover:bg-gray-50 rounded-lg transition-all duration-200"
                >
                  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                  </svg>
                  <span className="font-medium">Back</span>
                </Link>
              )}
              
              <div className="flex items-center space-x-3">
                <img 
                  src="/AffordableMeals.svg" 
                  alt="Affordable Meals" 
                  className="h-12 w-12 flex-shrink-0"
                  style={{ minWidth: '48px', minHeight: '48px' }}
                />
                <div>
                  <h1 className="text-2xl font-bold text-gray-900">
                    {title || 'Affordable Meals'}
                  </h1>
                  {subtitle && (
                    <p className="text-sm text-gray-600">{subtitle}</p>
                  )}
                </div>
              </div>
            </div>
            
            {/* Desktop Navigation */}
            <nav className="hidden md:flex items-center space-x-1">
              <Link
                to="/dashboard"
                className={`flex items-center space-x-2 px-4 py-2 rounded-lg font-medium transition-all duration-200 ${
                  activeRoute === 'dashboard'
                    ? 'bg-emerald-100 text-emerald-700' 
                    : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                }`}
              >
                <LayoutDashboard className="h-4 w-4" />
                <span>Dashboard</span>
              </Link>
              
              <Link
                to="/community"
                className={`flex items-center space-x-2 px-4 py-2 rounded-lg font-medium transition-all duration-200 ${
                  activeRoute === 'community'
                    ? 'bg-emerald-100 text-emerald-700' 
                    : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                }`}
              >
                <Users className="h-4 w-4" />
                <span>Community</span>
              </Link>
            </nav>
            
            {/* Right Section */}
            <div className="flex items-center space-x-3">
              {/* Online Status */}
              <div className={`hidden sm:flex items-center space-x-2 px-3 py-1 rounded-full text-xs font-medium ${
                isOnline 
                  ? 'text-emerald-700 bg-emerald-50' 
                  : 'text-red-700 bg-red-50'
              }`}>
                {isOnline ? (
                  <>
                    <Wifi className="h-3 w-3" />
                    <span>Online</span>
                  </>
                ) : (
                  <>
                    <WifiOff className="h-3 w-3" />
                    <span>Offline</span>
                  </>
                )}
              </div>

              {/* User Menu */}
              <UserMenu />
              
              {/* Mobile Menu Button */}
              <div className="md:hidden">
                <button
                  aria-label={mobileNavOpen ? 'Close navigation menu' : 'Open navigation menu'}
                  aria-expanded={mobileNavOpen}
                  onClick={() => setMobileNavOpen(prev => !prev)}
                  className="p-2 rounded-lg text-gray-600 hover:text-gray-900 hover:bg-gray-50 transition-colors"
                >
                  {mobileNavOpen ? (
                    <X className="w-5 h-5" />
                  ) : (
                    <Menu className="w-5 h-5" />
                  )}
                </button>
              </div>
            </div>
          </div>
          
          {/* Mobile Navigation */}
          {mobileNavOpen && (
            <div className="md:hidden py-4 border-t border-gray-200">
              <nav className="flex flex-col space-y-1">
                <Link
                  to="/dashboard"
                  onClick={() => setMobileNavOpen(false)}
                  className={`flex items-center space-x-2 px-3 py-2 rounded-lg font-medium transition-colors ${
                    activeRoute === 'dashboard'
                      ? 'bg-emerald-100 text-emerald-700'
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                  }`}
                >
                  <LayoutDashboard className="h-4 w-4" />
                  <span>Dashboard</span>
                </Link>
                
                <Link
                  to="/community"
                  onClick={() => setMobileNavOpen(false)}
                  className={`flex items-center space-x-2 px-3 py-2 rounded-lg font-medium transition-colors ${
                    activeRoute === 'community'
                      ? 'bg-emerald-100 text-emerald-700'
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                  }`}
                >
                  <Users className="h-4 w-4" />
                  <span>Community</span>
                </Link>
              </nav>
            </div>
          )}
        </div>
      </header>
    </>
  );
};

export default Navbar;