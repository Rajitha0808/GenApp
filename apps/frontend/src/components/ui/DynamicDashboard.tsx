'use client';

import React, { useState, useEffect } from 'react';

export interface DynamicDashboardProps {
  id: string;
  name: string;
  props?: {
    widgets?: Array<{
      id: string;
      type: 'stat' | 'chart' | 'table' | 'list';
      title: string;
      dataSource: string;
      size?: 'small' | 'medium' | 'large';
      position?: { x: number; y: number; w: number; h: number };
      config?: Record<string, any>;
    }>;
    layout?: 'grid' | 'flex';
    refreshInterval?: number;
  };
  styling?: {
    theme?: string;
    responsive?: boolean;
    custom?: Record<string, any>;
  };
  onError?: (error: Error) => void;
  children?: React.ReactNode;
}

export interface WidgetData {
  [key: string]: any;
}

export const DynamicDashboard: React.FC<DynamicDashboardProps> = ({
  id,
  name,
  props = {},
  styling,
  onError,
  children,
}) => {
  const [widgetData, setWidgetData] = useState<Record<string, WidgetData>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastRefresh, setLastRefresh] = useState<Date>(new Date());

  const widgets = props.widgets || [];

  // Fetch data for all widgets
  useEffect(() => {
    fetchWidgetData();
  }, [widgets]);

  // Auto-refresh if interval is set
  useEffect(() => {
    if (props.refreshInterval && props.refreshInterval > 0) {
      const interval = setInterval(fetchWidgetData, props.refreshInterval);
      return () => clearInterval(interval);
    }
  }, [props.refreshInterval, widgets]);

  const fetchWidgetData = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const dataPromises = widgets.map(async (widget) => {
        try {
          const response = await fetch(`/api/${widget.dataSource}?limit=5`);
          if (!response.ok) {
            throw new Error(`Failed to fetch data for ${widget.title}`);
          }
          const result = await response.json();
          return { widgetId: widget.id, data: result.success ? result.data : [] };
        } catch (error) {
          console.error(`Error fetching data for widget ${widget.id}:`, error);
          return { widgetId: widget.id, data: null, error };
        }
      });

      const results = await Promise.all(dataPromises);
      const newData: Record<string, WidgetData> = {};
      
      results.forEach(result => {
        if (result.data !== null) {
          newData[result.widgetId] = result.data;
        }
      });

      setWidgetData(newData);
      setLastRefresh(new Date());
    } catch (error) {
      console.error('Error fetching widget data:', error);
      setError(error instanceof Error ? error.message : 'Unknown error');
      onError?.(error instanceof Error ? error : new Error('Dashboard data fetch error'));
    } finally {
      setIsLoading(false);
    }
  };

  const renderWidget = (widget: any) => {
    const data = widgetData[widget.id];
    const widgetSize = widget.size || 'medium';

    const getSizeClasses = () => {
      switch (widgetSize) {
        case 'small':
          return 'col-span-1';
        case 'large':
          return 'col-span-3';
        default:
          return 'col-span-2';
      }
    };

    const renderStatWidget = () => {
      const count = Array.isArray(data) ? data.length : 0;
      const value = data && typeof data === 'object' && 'value' in data ? data.value : count;

      return (
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="flex-shrink-0 bg-primary-100 rounded-md p-3">
              <svg className="h-6 w-6 text-primary-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
            </div>
            <div className="ml-5 w-0 flex-1">
              <dl>
                <dt className="text-sm font-medium text-gray-500 truncate">{widget.title}</dt>
                <dd className="text-lg font-semibold text-gray-900">{value}</dd>
              </dl>
            </div>
          </div>
        </div>
      );
    };

    const renderTableWidget = () => {
      if (!data || !Array.isArray(data) || data.length === 0) {
        return (
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">{widget.title}</h3>
            <p className="text-sm text-gray-500">No data available</p>
          </div>
        );
      }

      const columns = Object.keys(data[0]).slice(0, 3); // Show first 3 columns

      return (
        <div className="bg-white rounded-lg shadow">
          <div className="px-4 py-5 sm:p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">{widget.title}</h3>
            <div className="overflow-hidden">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    {columns.map(col => (
                      <th key={col} className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        {col.charAt(0).toUpperCase() + col.slice(1)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {data.slice(0, 5).map((row, index) => (
                    <tr key={index}>
                      {columns.map(col => (
                        <td key={col} className="px-3 py-2 text-sm text-gray-900">
                          {row[col]}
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
    };

    const renderListWidget = () => {
      if (!data || !Array.isArray(data) || data.length === 0) {
        return (
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">{widget.title}</h3>
            <p className="text-sm text-gray-500">No items to display</p>
          </div>
        );
      }

      return (
        <div className="bg-white rounded-lg shadow">
          <div className="px-4 py-5 sm:p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">{widget.title}</h3>
            <ul className="space-y-3">
              {data.slice(0, 5).map((item, index) => (
                <li key={index} className="flex items-center justify-between">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">
                      {item.name || item.title || `Item ${index + 1}`}
                    </p>
                    <p className="text-sm text-gray-500 truncate">
                      {item.description || item.email || 'No description'}
                    </p>
                  </div>
                  <div className="flex-shrink-0">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                      Active
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      );
    };

    const renderChartWidget = () => {
      // Simple bar chart representation
      if (!data || !Array.isArray(data) || data.length === 0) {
        return (
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">{widget.title}</h3>
            <p className="text-sm text-gray-500">No data available</p>
          </div>
        );
      }

      const maxValue = Math.max(...data.map(item => item.value || item.count || 0));

      return (
        <div className="bg-white rounded-lg shadow">
          <div className="px-4 py-5 sm:p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">{widget.title}</h3>
            <div className="space-y-3">
              {data.slice(0, 5).map((item, index) => {
                const value = item.value || item.count || 0;
                const percentage = maxValue > 0 ? (value / maxValue) * 100 : 0;
                
                return (
                  <div key={index} className="flex items-center">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">
                        {item.name || item.label || `Item ${index + 1}`}
                      </p>
                      <div className="mt-1 w-full bg-gray-200 rounded-full h-2">
                        <div
                          className="bg-primary-600 h-2 rounded-full"
                          style={{ width: `${percentage}%` }}
                        ></div>
                      </div>
                    </div>
                    <div className="ml-3 flex-shrink-0">
                      <span className="text-sm font-medium text-gray-900">{value}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      );
    };

    const renderWidgetContent = () => {
      switch (widget.type) {
        case 'stat':
          return renderStatWidget();
        case 'table':
          return renderTableWidget();
        case 'list':
          return renderListWidget();
        case 'chart':
          return renderChartWidget();
        default:
          return (
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-medium text-gray-900 mb-4">{widget.title}</h3>
              <p className="text-sm text-gray-500">Unknown widget type: {widget.type}</p>
            </div>
          );
      }
    };

    return (
      <div key={widget.id} className={getSizeClasses()}>
        {renderWidgetContent()}
      </div>
    );
  };

  const renderLoadingState = () => (
    <div className="space-y-6">
      {[1, 2, 3, 4].map(i => (
        <div key={i} className="bg-white rounded-lg shadow p-6">
          <div className="animate-pulse">
            <div className="h-4 bg-gray-200 rounded w-3/4 mb-4"></div>
            <div className="space-y-2">
              <div className="h-3 bg-gray-200 rounded"></div>
              <div className="h-3 bg-gray-200 rounded w-5/6"></div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );

  const renderErrorState = () => (
    <div className="bg-red-50 border border-red-200 rounded-md p-6">
      <div className="flex">
        <div className="flex-shrink-0">
          <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
          </svg>
        </div>
        <div className="ml-3">
          <h3 className="text-sm font-medium text-red-800">Error loading dashboard</h3>
          <p className="mt-1 text-sm text-red-700">{error}</p>
          <button
            onClick={fetchWidgetData}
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
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
      </svg>
      <h3 className="mt-2 text-sm font-medium text-gray-900">No widgets configured</h3>
      <p className="mt-1 text-sm text-gray-500">Add widgets to display data on this dashboard.</p>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">{name}</h2>
          <p className="mt-1 text-sm text-gray-600">
            Last updated: {lastRefresh.toLocaleTimeString()}
          </p>
        </div>
        <div className="flex items-center space-x-3">
          <button
            onClick={fetchWidgetData}
            disabled={isLoading}
            className="px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 disabled:opacity-50"
          >
            {isLoading ? 'Refreshing...' : 'Refresh'}
          </button>
        </div>
      </div>

      {/* Dashboard Content */}
      {isLoading ? (
        renderLoadingState()
      ) : error ? (
        renderErrorState()
      ) : widgets.length === 0 ? (
        renderEmptyState()
      ) : (
        <div className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6`}>
          {widgets.map(widget => renderWidget(widget))}
        </div>
      )}

      {children}
    </div>
  );
};
