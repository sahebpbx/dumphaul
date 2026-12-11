import { useState } from 'react';

const TabList = ({ children, className = '', ...props }) => (
  <div role="tablist" className={`flex gap-1 ${className}`} {...props}>
    {children}
  </div>
);

const TabTrigger = ({ children, className = '', isActive, disabled, onClick, ...props }) => (
  <button
    role="tab"
    aria-selected={isActive}
    disabled={disabled}
    onClick={onClick}
    className={`
      px-4 py-2.5 text-sm font-medium text-slate-600 dark:text-slate-400
      transition-all duration-150
      focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-amber focus-visible:ring-offset-2
      disabled:opacity-50 disabled:cursor-not-allowed
      whitespace-nowrap
      ${isActive ? 'text-brand-amber border-b-2 border-brand-amber' : 'border-b-2 border-transparent hover:border-slate-300 dark:hover:border-slate-600'}
      ${className}
    `}
    {...props}
  >
    {children}
  </button>
);

const TabContent = ({ children, className = '', isActive, ...props }) => (
  <div
    role="tabpanel"
    hidden={!isActive}
    className={`animate-fade-in ${className}`}
    {...props}
  >
    {isActive ? children : null}
  </div>
);

const Tabs = ({ tabs = [], defaultTab, value, onChange, className = '', variant = 'line' }) => {
  const isControlled = value !== undefined;
  const [activeTab, setActiveTab] = useState(defaultTab || tabs[0]?.value);

  const currentTab = isControlled ? value : activeTab;

  const handleTabClick = (tabValue) => {
    if (!isControlled) {
      setActiveTab(tabValue);
    }
    onChange?.(tabValue);
  };

  const variants = {
    line: `
      border-b border-slate-200 dark:border-slate-700
      [&_[role="tab"]]:border-b-2 [&_[role="tab"]]:border-transparent
      [&_[role="tab"][aria-selected="true"]]:border-brand-amber [&_[role="tab"][aria-selected="true"]]:text-brand-amber
    `,
    enclosed: `
      bg-slate-100 dark:bg-slate-800 p-1 rounded-lg
      [&_[role="tab"]]:rounded-md
      [&_[role="tab"][aria-selected="true"]]:bg-white [&_[role="tab"][aria-selected="true"]]:dark:bg-slate-900
      [&_[role="tab"][aria-selected="true"]]:shadow-sm [&_[role="tab"][aria-selected="true"]]:text-slate-900
      [&_[role="tab"][aria-selected="true"]]:dark:text-slate-100
    `,
    soft: `
      [&_[role="tab"]]:rounded-lg
      [&_[role="tab"][aria-selected="true"]]:bg-brand-amber/10 [&_[role="tab"][aria-selected="true"]]:text-brand-amber
      [&_[role="tab"][aria-selected="true"]]:dark:bg-brand-amber/20 [&_[role="tab"][aria-selected="true"]]:dark:text-brand-amber-light
    `,
  };

  return (
    <div className={className}>
      <div
        role="tablist"
        aria-orientation="horizontal"
        className={`
          flex gap-1
          ${variants[variant]}
        `}
      >
        {tabs.map((tab) => (
          <button
            key={tab.value}
            role="tab"
            aria-selected={currentTab === tab.value}
            aria-controls={`tabpanel-${tab.value}`}
            id={`tab-${tab.value}`}
            onClick={() => handleTabClick(tab.value)}
            className={`
              px-4 py-2.5 text-sm font-medium text-slate-600 dark:text-slate-400
              transition-all duration-150
              focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-amber focus-visible:ring-offset-2
              disabled:opacity-50 disabled:cursor-not-allowed
              whitespace-nowrap
              ${tab.disabled && 'cursor-not-allowed'}
            `}
            disabled={tab.disabled}
          >
            {tab.icon &&
              (() => {
                const Icon = tab.icon;
                return typeof Icon === 'function' || (typeof Icon === 'object' && Icon !== null)
                  ? <Icon className="w-4 h-4 mr-2 inline" />
                  : <span className="flex items-center gap-2 mr-2">{Icon}</span>;
              })()}
            {tab.label}
            {tab.badge && (
              <span className="ml-2 px-1.5 py-0.5 text-xs font-medium bg-slate-200 text-slate-600 rounded-full dark:bg-slate-700 dark:text-slate-300">
                {tab.badge}
              </span>
            )}
          </button>
        ))}
      </div>
      <div className="mt-4">
        {tabs.map((tab) => {
          if (tab.content === undefined || tab.content === null) return null;
          return (
            <div
              key={tab.value}
              role="tabpanel"
              id={`tabpanel-${tab.value}`}
              aria-labelledby={`tab-${tab.value}`}
              hidden={currentTab !== tab.value}
              className="animate-fade-in"
            >
              {tab.content}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export { TabList, TabTrigger, TabContent };
export default Tabs;