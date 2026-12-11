const Skeleton = ({ className = '', variant = 'text', width, height, count = 1 }) => {
  const baseStyles = 'animate-pulse bg-slate-200 dark:bg-slate-700 rounded';

  const variants = {
    text: 'h-4',
    title: 'h-6 w-3/4',
    avatar: 'w-10 h-10 rounded-full',
    card: 'w-full h-40 rounded-xl',
    tableRow: 'h-12',
    button: 'h-10 w-24 rounded-lg',
    badge: 'h-5 w-16 rounded-full',
  };

  const renderSkeleton = (index) => (
    <div
      key={index}
      className={`${baseStyles} ${variants[variant]} ${className}`}
      style={{ width, height }}
    />
  );

  if (count > 1) {
    return (
      <div className="space-y-3">
        {[...Array(count)].map((_, i) => renderSkeleton(i))}
      </div>
    );
  }

  return renderSkeleton(0);
};

const SkeletonCard = ({ className = '' }) => (
  <div className={`bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 p-6 ${className}`}>
    <Skeleton variant="title" className="mb-4" />
    <Skeleton variant="text" className="mb-2" />
    <Skeleton variant="text" width="60%" className="mb-2" />
    <Skeleton variant="text" width="40%" />
  </div>
);

const SkeletonTable = ({ rows = 5, columns = 4, className = '' }) => (
  <div className={`bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden ${className}`}>
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead>
          <tr className="bg-slate-50 dark:bg-slate-800">
            {[...Array(columns)].map((_, i) => (
              <th key={i} className="px-4 py-3">
                <Skeleton variant="text" width="80%" />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {[...Array(rows)].map((_, rowIndex) => (
            <tr key={rowIndex} className="border-t border-slate-200 dark:border-slate-700">
              {[...Array(columns)].map((_, colIndex) => (
                <td key={colIndex} className="px-4 py-3">
                  <Skeleton variant="text" width="90%" />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </div>
);

const SkeletonList = ({ items = 5, className = '' }) => (
  <div className={`space-y-4 ${className}`}>
    {[...Array(items)].map((_, i) => (
      <div key={i} className="flex items-center gap-4 p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700">
        <Skeleton variant="avatar" />
        <div className="flex-1 space-y-2">
          <Skeleton variant="title" width="40%" />
          <Skeleton variant="text" width="60%" />
        </div>
        <Skeleton variant="badge" />
      </div>
    ))}
  </div>
);

export { Skeleton, SkeletonCard, SkeletonTable, SkeletonList };
export default Skeleton;