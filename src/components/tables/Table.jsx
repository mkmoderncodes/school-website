import React from 'react';
import { ChevronUp, ChevronDown } from 'lucide-react';

const Table = ({
  columns,
  data,
  loading,
  emptyMessage = 'No records found.',
  onSort,
  sortField,
  sortOrder,
  className = '',
}) => {
  if (loading) {
    return (
      <div className="overflow-x-auto">
        <table className={`w-full border-collapse ${className}`}>
          <thead>
            <tr>
              {columns.map((col) => (
                <th key={col.key} className="table-header text-left">{col.label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {[...Array(5)].map((_, i) => (
              <tr key={i} className="border-b border-gray-100">
                {columns.map((col) => (
                  <td key={col.key} className="px-6 py-4">
                    <div className="h-4 bg-gray-200 rounded animate-pulse w-3/4" />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  if (!data || data.length === 0) {
    return (
      <div className="overflow-x-auto">
        <table className={`w-full border-collapse ${className}`}>
          <thead>
            <tr>
              {columns.map((col) => (
                <th key={col.key} className="table-header text-left">{col.label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              <td colSpan={columns.length} className="text-center py-16 font-sans text-sm text-gray-400">
                {emptyMessage}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className={`w-full border-collapse ${className}`}>
        <thead>
          <tr>
            {columns.map((col) => (
              <th
                key={col.key}
                className={`table-header text-left ${col.sortable && onSort ? 'cursor-pointer select-none hover:bg-navy-800' : ''}`}
                style={{ width: col.width }}
                onClick={() => col.sortable && onSort && onSort(col.key)}
              >
                <div className="flex items-center gap-1">
                  {col.label}
                  {col.sortable && onSort && (
                    <span className="flex flex-col">
                      <ChevronUp size={10} className={sortField === col.key && sortOrder === 'asc' ? 'text-gold-400' : 'text-navy-600'} />
                      <ChevronDown size={10} className={sortField === col.key && sortOrder === 'desc' ? 'text-gold-400' : 'text-navy-600'} />
                    </span>
                  )}
                </div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row, rowIndex) => (
            <tr key={row.id || rowIndex} className="hover:bg-gray-50 transition-colors">
              {columns.map((col) => (
                <td key={col.key} className="table-cell">
                  {col.render ? col.render(row[col.key], row) : row[col.key] ?? '—'}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default Table;
