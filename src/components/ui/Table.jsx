import { forwardRef } from 'react';
import { ChevronUp, ChevronDown, ArrowUpDown } from 'lucide-react';

const Table = forwardRef(({
  columns = [],
  data = [],
  keyField = 'id',
  sortable = true,
  sortBy,
  sortOrder,
  onSort,
  selectable = false,
  selectedRows = [],
  onSelectionChange,
  rowClassName,
  onRowClick,
  emptyMessage = 'No data available',
  loading = false,
  className = '',
}, ref) => {
  const handleSort = (field) => {
    if (!sortable || !onSort) return;
    if (sortBy === field) {
      onSort(field, sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      onSort(field, 'asc');
    }
  };

  const isSelected = (row) => selectedRows.includes(row[keyField]);
  const allSelected = data.length > 0 && data.every(row => isSelected(row));

  const handleSelectAll = () => {
    if (!onSelectionChange) return;
    if (allSelected) {
      onSelectionChange([]);
    } else {
      onSelectionChange(data.map(row => row[keyField]));
    }
  };

  const handleSelectRow = (row) => {
    if (!onSelectionChange) return;
    if (isSelected(row)) {
      onSelectionChange(selectedRows.filter(id => id !== row[keyField]));
    } else {
      onSelectionChange([...selectedRows, row[keyField]]);
    }
  };

  if (loading) {
    return (
      <div className={`w-full ${className}`} ref={ref}>
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800">
                  {selectable && <th className="px-4 py-3 w-12" />}
                  {columns.map(col => (
                    <th key={col.field} className="px-4 py-3 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                      {col.header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[...Array(5)].map((_, i) => (
                  <tr key={i} className="border-t border-slate-200 dark:border-slate-700 animate-pulse">
                    {selectable && <td className="px-4 py-3" />}
                    {columns.map(col => (
                      <td key={col.field} className="px-4 py-3">
                        <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-3/4" />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`w-full ${className}`} ref={ref}>
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full" role="grid">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800">
                {selectable && (
                  <th className="px-4 py-3 w-12">
                    <input
                      type="checkbox"
                      checked={allSelected}
                      onChange={handleSelectAll}
                      className="w-4 h-4 text-brand-amber border-slate-300 rounded focus:ring-brand-amber"
                      aria-label="Select all rows"
                    />
                  </th>
                )}
                {columns.map(col => (
                  <th
                    key={col.field}
                    className={`
                      px-4 py-3 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider
                      ${col.sortable && sortable ? 'cursor-pointer select-none hover:bg-slate-100 dark:hover:bg-slate-700' : ''}
                    `}
                    onClick={() => col.sortable && sortable && handleSort(col.field)}
                    aria-sort={sortBy === col.field ? (sortOrder === 'asc' ? 'ascending' : 'descending') : 'none'}
                  >
                    <div className="flex items-center gap-1">
                      {col.header}
                      {col.sortable && sortable && sortBy === col.field && (
                        sortOrder === 'asc' ? <ChevronUp className="w-4 h-4 text-brand-amber" /> : <ChevronDown className="w-4 h-4 text-brand-amber" />
                      )}
                      {col.sortable && sortable && sortBy !== col.field && <ArrowUpDown className="w-4 h-4 text-slate-300" />}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
              {data.length === 0 ? (
                <tr>
                  <td colSpan={columns.length + (selectable ? 1 : 0)} className="px-4 py-12 text-center text-slate-500 dark:text-slate-400">
                    {emptyMessage}
                  </td>
                </tr>
              ) : (
                data.map((row, rowIndex) => (
                  <tr
                    key={row[keyField]}
                    className={`
                      transition-colors
                      ${onRowClick ? 'cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800' : ''}
                      ${isSelected(row) ? 'bg-brand-amber/5 dark:bg-brand-amber/10' : ''}
                      ${rowClassName ? rowClassName(row) : ''}
                    `}
                    onClick={() => onRowClick && onRowClick(row)}
                    onDoubleClick={() => row.onDoubleClick && row.onDoubleClick(row)}
                  >
                    {selectable && (
                      <td className="px-4 py-3">
                        <input
                          type="checkbox"
                          checked={isSelected(row)}
                          onChange={() => handleSelectRow(row)}
                          className="w-4 h-4 text-brand-amber border-slate-300 rounded focus:ring-brand-amber"
                          aria-label={`Select row ${rowIndex + 1}`}
                        />
                      </td>
                    )}
                    {columns.map(col => (
                      <td key={col.field} className="px-4 py-3">
                        {col.render ? col.render(row[col.field], row) : row[col.field]}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
});

Table.displayName = 'Table';

export default Table;