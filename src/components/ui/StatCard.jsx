import { forwardRef } from 'react';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';

const StatCard = ({
  title,
  value,
  change,
  changeLabel,
  icon: Icon,
  iconColor = 'brand-amber',
  variant = 'default', // default, highlight
  className = '',
}) => {
  const iconColors = {
    'brand-amber': 'text-brand-amber bg-brand-amber/10 dark:bg-brand-amber/20',
    'emerald': 'text-emerald-500 bg-emerald-100 dark:bg-emerald-900/30',
    'blue': 'text-blue-500 bg-blue-100 dark:bg-blue-900/30',
    'red': 'text-red-500 bg-red-100 dark:bg-red-900/30',
    'amber': 'text-amber-500 bg-amber-100 dark:bg-amber-900/30',
    'purple': 'text-purple-500 bg-purple-100 dark:bg-purple-900/30',
    'slate': 'text-slate-500 bg-slate-100 dark:bg-slate-800',
  };

  const variantStyles = {
    default: 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700',
    highlight: 'bg-brand-amber text-slate-950 border-brand-amber',
  };

  const getChangeColor = (change) => {
    if (change === undefined || change === null) return 'text-slate-400';
    if (change > 0) return 'text-emerald-600 dark:text-emerald-400';
    if (change < 0) return 'text-red-600 dark:text-red-400';
    return 'text-slate-400';
  };

  const getChangeIcon = (change) => {
    if (change === undefined || change === null || change === 0) return <Minus className="w-3 h-3" />;
    if (change > 0) return <TrendingUp className="w-3 h-3" />;
    return <TrendingDown className="w-3 h-3" />;
  };

  return (
    <div className={`${variantStyles[variant]} rounded-xl p-6 ${className}`}>
      <div className="flex items-start justify-between">
        <div>
          <p className={`text-sm font-medium ${variant === 'highlight' ? 'text-slate-700' : 'text-slate-500 dark:text-slate-400'}`}>
            {title}
          </p>
          <p className={`mt-2 text-3xl font-bold ${variant === 'highlight' ? 'text-slate-950' : 'text-slate-900 dark:text-slate-100'}`}>
            {value}
          </p>
          {change !== undefined && change !== null && (
            <div className="flex items-center gap-1 mt-3">
              <span className={`text-sm font-medium ${getChangeColor(change)}`}>
                {getChangeIcon(change)}
                {Math.abs(change)}%
              </span>
              {changeLabel && (
                <span className={`text-sm ${variant === 'highlight' ? 'text-slate-600' : 'text-slate-500 dark:text-slate-400'}`}>
                  {changeLabel}
                </span>
              )}
            </div>
          )}
        </div>
        {Icon && (
          <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${iconColors[iconColor]}`}>
            <Icon className="w-6 h-6" />
          </div>
        )}
      </div>
    </div>
  );
};

export default StatCard;