import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, ChevronDown } from 'lucide-react';

const DropdownMenu = ({ children, trigger, className = '' }) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);
  const triggerRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        if (triggerRef.current && !triggerRef.current.contains(event.target)) {
          setIsOpen(false);
        }
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      setIsOpen(false);
      triggerRef.current?.focus();
    }
  };

  const content = (
    <div
      ref={dropdownRef}
      className={`
        fixed z-50 min-w-[160px] bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700 shadow-lg
        py-1 animate-fade-in
        ${className}
      `}
      role="menu"
      tabIndex={-1}
      onKeyDown={handleKeyDown}
    >
      {children}
    </div>
  );

  return (
    <div className="inline-block relative">
      <div ref={triggerRef} onClick={() => setIsOpen(!isOpen)}>
        {trigger}
      </div>
      {isOpen && createPortal(content, document.body)}
    </div>
  );
};

const DropdownTrigger = ({ children, asChild = false, className = '', ...props }) => {
  if (asChild && children) {
    return React.cloneElement(children, {
      ...props,
      className: `${children.props.className || ''} ${className}`,
      onClick: (e) => {
        children.props.onClick?.(e);
      },
    });
  }
  return (
    <button
      className={`
        inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-slate-700 dark:text-slate-300
        bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-lg
        hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors
        focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-amber focus-visible:ring-offset-2
        ${className}
      `}
      {...props}
    >
      {children}
      <ChevronDown className="w-4 h-4 text-slate-500" />
    </button>
  );
};

const DropdownContent = ({ children, align = 'end', className = '', ...props }) => {
  return (
    <div
      className={`
        min-w-[180px] bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700 shadow-lg
        py-1 animate-fade-in
        ${className}
      `}
      role="menu"
      {...props}
    >
      {children}
    </div>
  );
};

const DropdownItem = ({ children, onClick, className = '', icon, destructive = false, disabled = false, ...props }) => {
  const handleClick = (e) => {
    if (!disabled && onClick) {
      onClick(e);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleClick(e);
    }
  };

  return (
    <button
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      disabled={disabled}
      className={`
        w-full flex items-center gap-2 px-3 py-2 text-sm text-slate-700 dark:text-slate-300
        hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors
        focus:outline-none focus:bg-slate-100 dark:focus:bg-slate-800
        ${destructive ? 'text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20' : ''}
        ${disabled ? 'opacity-50 cursor-not-allowed' : ''}
        ${className}
      `}
      role="menuitem"
      tabIndex={-1}
      {...props}
    >
      {icon && <span className="w-4 h-4 flex-shrink-0">{icon}</span>}
      <span className="flex-1">{children}</span>
    </button>
  );
};

const DropdownSeparator = ({ className = '' }) => (
  <div className={`h-px bg-slate-200 dark:bg-slate-700 my-1 ${className}`} role="separator" />
);

const DropdownLabel = ({ children, className = '' }) => (
  <div className={`px-3 py-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wide ${className}`}>
    {children}
  </div>
);

export { DropdownMenu, DropdownTrigger, DropdownContent, DropdownItem, DropdownSeparator, DropdownLabel };
export default DropdownMenu;