export const Card = ({ children, className = '', padded = true, hover = false, bordered = true }) => {
  return (
    <div
      className={`
        bg-white dark:bg-slate-900 rounded-xl
        ${bordered ? 'border border-slate-200 dark:border-slate-700' : ''}
        ${padded ? 'p-6' : ''}
        ${hover ? 'transition-shadow duration-200 hover:shadow-lg cursor-pointer' : ''}
        ${className}
      `}
    >
      {children}
    </div>
  );
};

export const CardHeader = ({ children, className = '', action }) => {
  return (
    <div className={`flex items-center justify-between mb-4 ${className}`}>
      <div>{children}</div>
      {action && <div className="flex-shrink-0 ml-4">{action}</div>}
    </div>
  );
};

export const CardTitle = ({ children, className = '', subtitle }) => {
  return (
    <div>
      <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">{children}</h3>
      {subtitle && <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">{subtitle}</p>}
    </div>
  );
};

export const CardContent = ({ children, className = '' }) => {
  return <div className={className}>{children}</div>;
};

export const CardFooter = ({ children, className = '', divided = true }) => {
  return (
    <div className={`mt-4 pt-4 ${divided ? 'border-t border-slate-200 dark:border-slate-700' : ''} ${className}`}>
      {children}
    </div>
  );
};

export default Card;