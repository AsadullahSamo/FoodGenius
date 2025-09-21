import React, { useState, useCallback, useMemo } from 'react';
import { CheckCircle, XCircle, Info, X } from 'lucide-react';

interface Notification {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}

let notificationId = 0;

const notificationConfig = {
  success: { icon: CheckCircle, styles: 'bg-green-50 border-green-200 text-green-800', iconColor: 'text-green-600' },
  error: { icon: XCircle, styles: 'bg-red-50 border-red-200 text-red-800', iconColor: 'text-red-600' },
  info: { icon: Info, styles: 'bg-blue-50 border-blue-200 text-blue-800', iconColor: 'text-blue-600' }
};

// Hook for notification management
export const useNotification = () => {
  const [notifications, setNotifications] = useState<Notification[]>([]);

  const addNotification = useCallback((type: 'success' | 'error' | 'info', message: string) => {
    const id = `notification-${++notificationId}`;
    const notification = { id, type, message };
    
    setNotifications(prev => [...prev, notification]);
    
    setTimeout(() => {
      setNotifications(prev => prev.filter(n => n.id !== id));
    }, 4000);
    
    return id;
  }, []);

  const removeNotification = useCallback((id: string) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  }, []);

  const helpers = useMemo(() => ({
    success: (message: string) => addNotification('success', message),
    error: (message: string) => addNotification('error', message),
    info: (message: string) => addNotification('info', message)
  }), [addNotification]);

  return {
    notifications,
    addNotification,
    removeNotification,
    ...helpers
  };
};

// Container component for rendering notifications
interface NotificationContainerProps {
  notifications: Notification[];
  onRemove: (id: string) => void;
}

export const NotificationContainer: React.FC<NotificationContainerProps> = ({ notifications, onRemove }) => {
  return (
    <div className="fixed top-4 right-4 z-50 space-y-2 max-w-sm" aria-live="polite" aria-label="Notifications">
      {notifications.map((notification) => {
        const config = notificationConfig[notification.type];
        const IconComponent = config.icon;
        return (
          <div key={notification.id} className={`flex items-start p-4 rounded-lg border shadow-lg transition-all duration-300 ${config.styles}`} role="alert">
            <IconComponent className={`h-5 w-5 ${config.iconColor} flex-shrink-0`} />
            <p className="ml-3 flex-1 text-sm font-medium">{notification.message}</p>
            <button
              type="button"
              className="ml-4 flex-shrink-0 rounded-md p-1.5 hover:bg-black/5 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500"
              onClick={() => onRemove(notification.id)}
              aria-label="Close notification"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};

// Default export for convenience - provides both hook and container
export default NotificationContainer;
