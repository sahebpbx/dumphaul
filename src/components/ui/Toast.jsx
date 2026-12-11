import { useState, useEffect, createContext, useContext, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X, CheckCircle, AlertCircle, AlertTriangle, Info } from 'lucide-react';

const ToastContext = createContext();

const toastIcons = {
  success: CheckCircle,
  error: AlertCircle,
  warning: AlertTriangle,
  info: Info,
};

const toastStyles = {
  success: 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-300 dark:border-emerald-800',
  error: 'bg-red-50 text-red-800 border-red-200 dark:bg-red-900/30 dark:text-red-300 dark:border-red-800',
  warning: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-900/30 dark:text-amber-300 dark:border-amber-800',
  info: 'bg-blue-50 text-blue-800 border-blue-200 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-800',
};

let toastIdCounter = 0;

function generateToastId() {
  return `toast_${Date.now()}_${++toastIdCounter}`;
}

const Toast = ({ toast, onClose }) => {
  const Icon = toastIcons[toast.type] || Info;

  return (
    <div
      className={`
        flex items-start gap-3 p-4 rounded-xl border shadow-lg
        min-w-[300px] max-w-md animate-slide-in-right
        ${toastStyles[toast.type]}
      `}
      role="alert"
      aria-live="polite"
    >
      <Icon className="w-5 h-5 flex-shrink-0 mt-0.5" />
      <div className="flex-1 min-w-0">
        {toast.title && <p className="font-medium">{toast.title}</p>}
        {toast.message && <p className="text-sm mt-1 opacity-90">{toast.message}</p>}
      </div>
      <button
        onClick={() => onClose(toast.id)}
        className="flex-shrink-0 p-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
        aria-label="Dismiss"
      >
        <X className="w-4 h-4 opacity-50 hover:opacity-100" />
      </button>
    </div>
  );
};

const Toaster = ({ toasts, onClose }) => {
  if (toasts.length === 0) return null;

  const toastElements = toasts.map(toast => (
    <Toast key={toast.id} toast={toast} onClose={onClose} />
  ));

  return createPortal(
    <div
      className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 w-full max-w-md"
      role="region"
      aria-label="Notifications"
    >
      {toastElements}
    </div>,
    document.body
  );
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const addToast = (toast) => {
    const id = generateToastId();
    const newToast = {
      id,
      type: 'info',
      duration: 5000,
      ...toast,
    };
    setToasts(prev => [...prev, newToast]);

    if (newToast.duration > 0) {
      setTimeout(() => removeToast(id), newToast.duration);
    }

    return id;
  };

  const removeToast = (id) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  const clearToasts = () => {
    setToasts([]);
  };

  return (
    <ToastContext.Provider value={{ toasts, addToast, removeToast, clearToasts }}>
      {children}
      <Toaster toasts={toasts} onClose={removeToast} />
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
}

// Convenience functions
export const toast = {
  success: (title, message) => ({ type: 'success', title, message }),
  error: (title, message) => ({ type: 'error', title, message }),
  warning: (title, message) => ({ type: 'warning', title, message }),
  info: (title, message) => ({ type: 'info', title, message }),
};

export default Toast;