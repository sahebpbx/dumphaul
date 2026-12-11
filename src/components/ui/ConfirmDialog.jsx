import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, CheckCircle, X } from 'lucide-react';
import Button from './Button';

const ConfirmDialog = ({
  isOpen,
  onClose,
  onConfirm,
  title = 'Confirm Action',
  message = 'Are you sure you want to proceed?',
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'danger', // danger, warning, info, success
  loading = false,
  className = '',
}) => {
  const variants = {
    danger: {
      icon: AlertTriangle,
      iconClass: 'text-red-500',
      buttonClass: 'bg-red-600 hover:bg-red-700',
      focusRing: 'focus-visible:ring-red-500',
    },
    warning: {
      icon: AlertTriangle,
      iconClass: 'text-amber-500',
      buttonClass: 'bg-amber-600 hover:bg-amber-700',
      focusRing: 'focus-visible:ring-amber-500',
    },
    info: {
      icon: CheckCircle,
      iconClass: 'text-blue-500',
      buttonClass: 'bg-blue-600 hover:bg-blue-700',
      focusRing: 'focus-visible:ring-blue-500',
    },
    success: {
      icon: CheckCircle,
      iconClass: 'text-emerald-500',
      buttonClass: 'bg-emerald-600 hover:bg-emerald-700',
      focusRing: 'focus-visible:ring-emerald-500',
    },
  };

  const { icon: Icon, iconClass, buttonClass, focusRing } = variants[variant];

  useEffect(() => {
    if (!isOpen) return;
    const handleEscape = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleEscape);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.body.style.overflow = '';
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const dialogContent = (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-sm animate-fade-in"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        className={`
          relative w-full max-w-md bg-white dark:bg-slate-900 rounded-xl shadow-2xl
          animate-scale-in ${className}
        `}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        aria-describedby="confirm-dialog-message"
      >
        <div className="p-6 text-center">
          <div className={`w-14 h-14 rounded-full mx-auto mb-4 flex items-center justify-center bg-slate-100 dark:bg-slate-800 ${iconClass}`}>
            <Icon className="w-7 h-7" />
          </div>
          <h2 id="confirm-dialog-title" className="text-xl font-semibold text-slate-900 dark:text-slate-100 mb-2">
            {title}
          </h2>
          <p id="confirm-dialog-message" className="text-slate-600 dark:text-slate-400 mb-6">
            {message}
          </p>
          <div className="flex gap-3 justify-center">
            <Button
              variant="outline"
              onClick={onClose}
              disabled={loading}
              className="w-32"
            >
              {cancelLabel}
            </Button>
            <Button
              variant={variant === 'danger' ? 'danger' : variant === 'success' ? 'success' : 'primary'}
              onClick={onConfirm}
              disabled={loading}
              loading={loading}
              className="w-32"
            >
              {confirmLabel}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );

  return createPortal(dialogContent, document.body);
};

export default ConfirmDialog;