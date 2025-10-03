import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { NotificationToast } from '../components/shared/NotificationToast';

type Toast = { id: string; message: string; type?: 'success' | 'error' | 'info'; duration?: number };

const ToastContext = createContext<{
  toasts: Toast[];
  show: (message: string, type?: Toast['type'], duration?: number) => void;
  remove: (id: string) => void;
} | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const remove = useCallback((id: string) => setToasts(t => t.filter(x => x.id !== id)), []);
  const show = useCallback((message: string, type?: Toast['type'], duration?: number) => {
    const id = Math.random().toString(36).slice(2);
    setToasts(t => [...t, { id, message, type, duration }]);
    window.setTimeout(() => remove(id), duration ?? 3200);
  }, [remove]);
  const value = useMemo(() => ({ toasts, show, remove }), [toasts, show, remove]);
  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="fixed bottom-4 right-4 space-y-2 z-50">
        {toasts.map(t => (
          <NotificationToast
            key={t.id}
            id={t.id}
            message={t.message}
            type={t.type}
            duration={t.duration}
            onDismiss={remove}
          />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}
