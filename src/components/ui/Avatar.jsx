import { getInitials } from '../../lib/format';

const sizes = {
  xs: 'w-6 h-6 text-xs',
  sm: 'w-8 h-8 text-sm',
  md: 'w-10 h-10 text-base',
  lg: 'w-12 h-12 text-lg',
  xl: 'w-16 h-16 text-xl',
  '2xl': 'w-20 h-20 text-2xl',
};

const Avatar = ({ src, alt, name, size = 'md', className = '', fallbackColor }) => {

  const colors = [
    'bg-brand-amber/20 text-brand-amber-dark',
    'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
    'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300',
    'bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-300',
    'bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-300',
    'bg-sky-100 text-sky-700 dark:bg-sky-900/30 dark:text-sky-300',
    'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300',
    'bg-pink-100 text-pink-700 dark:bg-pink-900/30 dark:text-pink-300',
  ];

  const getColor = (str) => {
    if (fallbackColor) return fallbackColor;
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = str.charCodeAt(i) + ((hash << 5) - hash);
    }
    return colors[Math.abs(hash) % colors.length];
  };

  const initials = name ? getInitials(name) : '?';
  const colorClass = name ? getColor(name) : colors[0];

  if (src) {
    return (
      <img
        src={src}
        alt={alt || name || 'Avatar'}
        className={`${sizes[size]} rounded-full object-cover ${className}`}
      />
    );
  }

  return (
    <div
      className={`${sizes[size]} rounded-full flex items-center justify-center font-medium ${colorClass} ${className}`}
      aria-label={name || 'User avatar'}
    >
      {initials}
    </div>
  );
};

const AvatarGroup = ({ children, className = '', max = 5, size = 'md', ...props }) => {
  const kids = Array.isArray(children) ? children : [children];
  const visible = kids.slice(0, max);
  const remaining = kids.length - max;

  return (
    <div className={`flex -space-x-2 ${className}`} {...props}>
      {visible.map((child, index) => (
        <span key={index} className="relative z-10">
          {child}
        </span>
      ))}
      {remaining > 0 && (
        <span className="relative z-0">
          <div className={`${sizes[size]} rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center font-medium text-slate-600 dark:text-slate-400 border-2 border-white dark:border-slate-900`}>
            +{remaining}
          </div>
        </span>
      )}
    </div>
  );
};

export { Avatar, AvatarGroup };
export default Avatar;