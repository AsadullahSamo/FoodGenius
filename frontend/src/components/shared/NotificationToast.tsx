import { useEffect } from 'react';

type ToastType = 'success' | 'error' | 'info';

export interface NotificationToastProps {
  id: string;
  message: string;
  type?: ToastType;
  onDismiss?: (id: string) => void;
  duration?: number;
}

const typeStyles: Record<ToastType, string> = {
  success: 'bg-emerald-600 text-white border border-emerald-400',
  error: 'bg-rose-600 text-white border border-rose-400',
  info: 'bg-gray-900 text-white border border-gray-700',
};

export function NotificationToast({ id, message, type = 'info', onDismiss, duration = 3000 }: NotificationToastProps) {
  useEffect(() => {
    if (!onDismiss) return;
    const timer = window.setTimeout(() => onDismiss(id), duration);
    return () => window.clearTimeout(timer);
  }, [id, onDismiss, duration]);

  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex items-start gap-3 px-4 py-3 rounded-xl shadow-lg backdrop-blur ${typeStyles[type]}`}
    >
      <span className="font-medium text-sm leading-snug">{message}</span>
      {onDismiss && (
        <button
          onClick={() => onDismiss(id)}
          className="ml-auto text-xs text-white/80 hover:text-white focus:outline-none focus:ring-2 focus:ring-white/40 rounded"
          aria-label="Dismiss notification"
        >
          Dismiss
        </button>
      )}
    </div>
  );
}
