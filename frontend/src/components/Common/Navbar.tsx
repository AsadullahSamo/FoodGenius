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
      {/* Offline Banner with Animation */}
      {!isOnline && (
        <div className="bg-gradient-to-r from-amber-500 to-orange-500 text-white text-center py-3 px-4 text-sm font-semibold shadow-lg">
          <div className="flex items-center justify-center space-x-2">
            <WifiOff className="h-4 w-4" />
            <span>You're offline. Please check your internet connection.</span>
          </div>
        </div>
      )}

      <header className="bg-gradient-to-r from-green-50 via-emerald-50 to-teal-50 border-b border-green-200 sticky top-0 z-40 shadow-lg backdrop-blur-md bg-opacity-95">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4" style={{ minHeight: '80px' }}>
            
            {/* Logo and Title Section */}
            <div className="flex items-center space-x-4">
              {showBackButton && (
                <Link
                  to="/dashboard"
                  className="group flex items-center space-x-2 px-4 py-2.5 text-gray-600 hover:text-emerald-600 hover:bg-emerald-50 rounded-xl transition-all duration-300 ease-in-out transform hover:scale-105"
                >
                  <svg 
                    className="h-5 w-5 transition-transform duration-300 group-hover:-translate-x-1" 
                    fill="none" 
                    stroke="currentColor" 
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
                  </svg>
                  <span className="font-semibold">Back</span>
                </Link>
              )}
              
              <div className="flex items-center space-x-4">
                <div className="relative group mx-10">
                  <div className="absolute -inset-1 bg-gradient-to-r from-emerald-400 to-teal-400 rounded-2xl opacity-0"></div>
                  <img 
                    src="/AffordableMeals.svg" 
                    alt="Affordable Meals" 
                    className="relative h-14 w-14"
                    style={{ minWidth: '56px', minHeight: '56px', scale: 2}}
                  />
                </div>
                <div>
                  <h1 className="text-2xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent">
                    {title || 'Affordable Meals'}
                  </h1>
                  {subtitle && (
                    <p className="text-sm text-gray-500 font-medium mt-0.5">{subtitle}</p>
                  )}
                </div>
              </div>
            </div>
            
            {/* Desktop Navigation */}
            <nav className="hidden md:flex items-center space-x-2 bg-gray-50 rounded-2xl p-1.5">
              <Link
                to="/dashboard"
                className={`flex items-center space-x-2 px-5 py-2.5 rounded-xl font-semibold transition-all duration-300 ease-in-out ${
                  activeRoute === 'dashboard'
                    ? 'bg-white text-emerald-600 shadow-md transform scale-105' 
                    : 'text-gray-600 hover:text-emerald-600 hover:bg-white hover:shadow-sm'
                }`}
              >
                <LayoutDashboard className="h-4 w-4" />
                <span>Dashboard</span>
              </Link>
              
              <Link
                to="/community"
                className={`flex items-center space-x-2 px-5 py-2.5 rounded-xl font-semibold transition-all duration-300 ease-in-out ${
                  activeRoute === 'community'
                    ? 'bg-white text-emerald-600 shadow-md transform scale-105' 
                    : 'text-gray-600 hover:text-emerald-600 hover:bg-white hover:shadow-sm'
                }`}
              >
                <Users className="h-4 w-4" />
                <span>Community</span>
              </Link>
            </nav>
            
            {/* Right Section */}
            <div className="flex items-center space-x-4">
              {/* Online Status with Pulse */}
              <div className={`hidden sm:flex items-center space-x-2 px-4 py-2 rounded-full text-xs font-semibold shadow-sm transition-all duration-300 ${
                isOnline 
                  ? 'text-emerald-700 bg-emerald-50 border border-emerald-200' 
                  : 'text-red-700 bg-red-50 border border-red-200'
              }`}>
                {isOnline ? (
                  <>
                    <Wifi className="h-3.5 w-3.5 animate-pulse" />
                    <span>Online</span>
                  </>
                ) : (
                  <>
                    <WifiOff className="h-3.5 w-3.5" />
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
                  className="p-2.5 rounded-xl text-gray-600 hover:text-emerald-600 hover:bg-emerald-50 transition-all duration-300 transform hover:scale-110"
                >
                  {mobileNavOpen ? (
                    <X className="w-6 h-6" />
                  ) : (
                    <Menu className="w-6 h-6" />
                  )}
                </button>
              </div>
            </div>
          </div>
          
          {/* Mobile Navigation with Slide Animation */}
          {mobileNavOpen && (
            <div className="md:hidden py-4 border-t border-gray-100 animate-in slide-in-from-top duration-300">
              <nav className="flex flex-col space-y-2">
                <Link
                  to="/dashboard"
                  onClick={() => setMobileNavOpen(false)}
                  className={`flex items-center space-x-3 px-4 py-3 rounded-xl font-semibold transition-all duration-300 transform hover:translate-x-1 ${
                    activeRoute === 'dashboard'
                      ? 'bg-gradient-to-r from-emerald-50 to-teal-50 text-emerald-700 shadow-sm border border-emerald-200'
                      : 'text-gray-600 hover:text-emerald-600 hover:bg-gray-50'
                  }`}
                >
                  <LayoutDashboard className="h-5 w-5" />
                  <span>Dashboard</span>
                </Link>
                
                <Link
                  to="/community"
                  onClick={() => setMobileNavOpen(false)}
                  className={`flex items-center space-x-3 px-4 py-3 rounded-xl font-semibold transition-all duration-300 transform hover:translate-x-1 ${
                    activeRoute === 'community'
                      ? 'bg-gradient-to-r from-emerald-50 to-teal-50 text-emerald-700 shadow-sm border border-emerald-200'
                      : 'text-gray-600 hover:text-emerald-600 hover:bg-gray-50'
                  }`}
                >
                  <Users className="h-5 w-5" />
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