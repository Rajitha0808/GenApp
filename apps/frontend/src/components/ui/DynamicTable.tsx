'use client';

import React, { useState, useEffect } from 'react';

export interface DynamicTableProps {
  id: string;
  name: string;
  props?: {
    table?: string;
    columns?: string[];
    pageSize?: number;
    searchable?: boolean;
    sortable?: boolean;
    filterable?: boolean;
    actions?: Array<{
      label: string;
      action: 'edit' | 'delete' | 'view';
      endpoint?: string;
    }>;
  };
  styling?: {
    theme?: string;
    responsive?: boolean;
    custom?: Record<string, any>;
  };
  onError?: (error: Error) => void;
  children?: React.ReactNode;
}

export interface TableColumn {
  key: string;
  label: string;
  type: string;
  sortable: boolean;
  filterable: boolean;
}

export interface TableData {
  [key: string]: any;
}

export const DynamicTable: React.FC<DynamicTableProps> = ({
  id,
  name,
  props = {},
  styling,
  onError,
  children,
}) => {
  const [data, setData] = useState<TableData[]>([]);
  const [columns, setColumns] = useState<TableColumn[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: props.pageSize || 10,
    total: 0,
    totalPages: 0,
  });
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [sort, setSort] = useState<{ field: string; order: 'asc' | 'desc' } | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  // Fetch data when component mounts or dependencies change
  useEffect(() => {
    if (props.table) {
      fetchData();
    }
  }, [props.table, pagination.page, pagination.limit, filters, sort, searchTerm]);

  const fetchData = async () => {
    if (!props.table) return;

    setIsLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams({
        page: pagination.page.toString(),
        limit: pagination.limit.toString(),
      });

      // Add search term if searchable
      if (props.searchable && searchTerm) {
        params.set('search', searchTerm);
      }

      // Add filters
      Object.entries(filters).forEach(([key, value]) => {
        if (value) params.set(key, value);
      });

      // Add sort
      if (sort) {
        params.set('sort', sort.field);
        params.set('order', sort.order);
      }

      const response = await fetch(`/api/${props.table}?${params}`);
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const result = await response.json();
      
      if (result.success) {
        setData(result.data || []);
        setPagination(prev => ({
          ...prev,
          total: result.meta?.total || 0,
          totalPages: Math.ceil((result.meta?.total || 0) / prev.limit),
        }));

        // Generate columns if not provided
        if (!props.columns && result.data && result.data.length > 0) {
          const generatedColumns = Object.keys(result.data[0]).map(key => ({
            key,
            label: key.charAt(0).toUpperCase() + key.slice(1).replace(/([A-Z])/g, ' $1'),
            type: typeof result.data[0][key],
            sortable: props.sortable !== false,
            filterable: props.filterable !== false,
          }));
          setColumns(generatedColumns);
        } else if (props.columns) {
          const mappedColumns = props.columns.map(col => ({
            key: col,
            label: col.charAt(0).toUpperCase() + col.slice(1).replace(/([A-Z])/g, ' $1'),
            type: 'string',
            sortable: props.sortable !== false,
            filterable: props.filterable !== false,
          }));
          setColumns(mappedColumns);
        }
      } else {
        throw new Error(result.error?.message || 'Failed to fetch data');
      }
    } catch (error) {
      console.error('Error fetching table data:', error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      setError(errorMessage);
      onError?.(error instanceof Error ? error : new Error('Data fetch error'));
    } finally {
      setIsLoading(false);
    }
  };

  const handleSort = (field: string) => {
    if (!props.sortable) return;

    setSort(prev => {
      if (prev?.field === field) {
        return { field, order: prev.order === 'asc' ? 'desc' : 'asc' };
      }
      return { field, order: 'asc' };
    });
  };

  const handleFilter = (field: string, value: string) => {
    setFilters(prev => ({ ...prev, [field]: value }));
    setPagination(prev => ({ ...prev, page: 1 })); // Reset to first page
  };

  const handleSearch = (value: string) => {
    setSearchTerm(value);
    setPagination(prev => ({ ...prev, page: 1 })); // Reset to first page
  };

  const handlePageChange = (page: number) => {
    setPagination(prev => ({ ...prev, page }));
  };

  const handleAction = async (action: string, rowData: TableData) => {
    if (!props.table) return;

    try {
      let url = `/api/${props.table}`;
      let method = 'GET';

      switch (action) {
        case 'edit':
          // Navigate to edit page or open modal
          console.log('Edit:', rowData);
          break;
        case 'delete':
          url += `/${rowData.id}`;
          method = 'DELETE';
          
          if (confirm('Are you sure you want to delete this item?')) {
            const response = await fetch(url, { method });
            if (response.ok) {
              fetchData(); // Refresh data
            } else {
              throw new Error('Failed to delete item');
            }
          }
          break;
        case 'view':
          // Navigate to view page or open modal
          console.log('View:', rowData);
          break;
      }
    } catch (error) {
      console.error('Error performing action:', error);
      onError?.(error instanceof Error ? error : new Error('Action error'));
    }
  };

  const renderCell = (value: any, column: TableColumn) => {
    if (value === null || value === undefined) {
      return <span className="text-gray-400">—</span>;
    }

    switch (column.type) {
      case 'boolean':
        return (
          <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
            value ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
          }`}>
            {value ? 'Yes' : 'No'}
          </span>
        );
      case 'number':
        return <span className="font-mono">{value}</span>;
      case 'object':
        return <span className="text-xs text-gray-600">{JSON.stringify(value)}</span>;
      default:
        // Check if it's a date string
        if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}/.test(value)) {
          return <span className="text-sm">{new Date(value).toLocaleDateString()}</span>;
        }
        return <span className="text-sm">{value}</span>;
    }
  };

  const renderLoadingState = () => (
    <div className="flex items-center justify-center py-12">
      <div className="flex items-center space-x-3">
        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary-600"></div>
        <span className="text-sm text-gray-600">Loading data...</span>
      </div>
    </div>
  );

  const renderErrorState = () => (
    <div className="bg-red-50 border border-red-200 rounded-md p-4">
      <div className="flex">
        <div className="flex-shrink-0">
          <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
          </svg>
        </div>
        <div className="ml-3">
          <h3 className="text-sm font-medium text-red-800">Error loading data</h3>
          <p className="mt-1 text-sm text-red-700">{error}</p>
          <button
            onClick={fetchData}
            className="mt-2 text-sm text-red-600 hover:text-red-800 underline"
          >
            Try again
          </button>
        </div>
      </div>
    </div>
  );

  const renderEmptyState = () => (
    <div className="text-center py-12">
      <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
      </svg>
      <h3 className="mt-2 text-sm font-medium text-gray-900">No data</h3>
      <p className="mt-1 text-sm text-gray-500">No records found matching your criteria.</p>
    </div>
  );

  if (!props.table) {
    return (
      <div className="bg-yellow-50 border border-yellow-200 rounded-md p-4">
        <div className="text-center">
          <h3 className="text-sm font-medium text-yellow-800">Table not specified</h3>
          <p className="mt-1 text-sm text-yellow-700">Please specify a table name in the component props.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white shadow-sm rounded-lg border border-gray-200">
      <div className="px-4 py-5 sm:p-6">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-medium text-gray-900">
            {name.charAt(0).toUpperCase() + name.slice(1)}
          </h3>
          
          {props.searchable && (
            <div className="flex items-center space-x-3">
              <input
                type="text"
                placeholder="Search..."
                value={searchTerm}
                onChange={(e) => handleSearch(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              />
            </div>
          )}
        </div>

        {/* Filters */}
        {props.filterable && columns.length > 0 && (
          <div className="mb-4 flex flex-wrap gap-2">
            {columns.map(column => (
              <input
                key={column.key}
                type="text"
                placeholder={`Filter by ${column.label}`}
                value={filters[column.key] || ''}
                onChange={(e) => handleFilter(column.key, e.target.value)}
                className="px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-primary-500"
              />
            ))}
          </div>
        )}

        {/* Table */}
        <div className="overflow-hidden shadow ring-1 ring-black ring-opacity-5 md:rounded-lg">
          {isLoading ? (
            renderLoadingState()
          ) : error ? (
            renderErrorState()
          ) : data.length === 0 ? (
            renderEmptyState()
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-300">
                <thead className="bg-gray-50">
                  <tr>
                    {columns.map(column => (
                      <th
                        key={column.key}
                        className={`px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider ${
                          column.sortable ? 'cursor-pointer hover:bg-gray-100' : ''
                        }`}
                        onClick={() => column.sortable && handleSort(column.key)}
                      >
                        <div className="flex items-center space-x-1">
                          <span>{column.label}</span>
                          {column.sortable && sort?.field === column.key && (
                            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                              <path
                                fillRule="evenodd"
                                d={sort.order === 'asc' 
                                  ? "M14.707 12.707a1 1 0 01-1.414 0L10 9.414l-3.293 3.293a1 1 0 01-1.414-1.414l4-4a1 1 0 011.414 0l4 4a1 1 0 010 1.414z"
                                  : "M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z"
                                }
                                clipRule="evenodd"
                              />
                            </svg>
                          )}
                        </div>
                      </th>
                    ))}
                    {props.actions && props.actions.length > 0 && (
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Actions
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {data.map((row, index) => (
                    <tr key={index} className="hover:bg-gray-50">
                      {columns.map(column => (
                        <td key={column.key} className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {renderCell(row[column.key], column)}
                        </td>
                      ))}
                      {props.actions && props.actions.length > 0 && (
                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                          <div className="flex justify-end space-x-2">
                            {props.actions.map(action => (
                              <button
                                key={action.action}
                                onClick={() => handleAction(action.action, row)}
                                className="text-primary-600 hover:text-primary-900"
                              >
                                {action.label}
                              </button>
                            ))}
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Pagination */}
        {pagination.totalPages > 1 && (
          <div className="mt-4 flex items-center justify-between">
            <div className="text-sm text-gray-700">
              Showing {((pagination.page - 1) * pagination.limit) + 1} to{' '}
              {Math.min(pagination.page * pagination.limit, pagination.total)} of{' '}
              {pagination.total} results
            </div>
            <div className="flex space-x-2">
              <button
                onClick={() => handlePageChange(pagination.page - 1)}
                disabled={pagination.page === 1}
                className="px-3 py-1 border border-gray-300 rounded-md text-sm disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Previous
              </button>
              <span className="px-3 py-1 text-sm">
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <button
                onClick={() => handlePageChange(pagination.page + 1)}
                disabled={pagination.page === pagination.totalPages}
                className="px-3 py-1 border border-gray-300 rounded-md text-sm disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Next
              </button>
            </div>
          </div>
        )}

        {children}
      </div>
    </div>
  );
};
