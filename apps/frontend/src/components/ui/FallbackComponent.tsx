'use client';

import React from 'react';

export interface FallbackComponentProps {
  componentType: string;
  componentName: string;
  props?: Record<string, any>;
  styling?: {
    theme?: string;
    responsive?: boolean;
    custom?: Record<string, any>;
  };
  children?: React.ReactNode;
}

export const FallbackComponent: React.FC<FallbackComponentProps> = ({
  componentType,
  componentName,
  props,
  styling,
  children,
}) => {
  const getStylingClasses = () => {
    const baseClasses = 'border-2 border-dashed border-gray-300 rounded-lg p-6 bg-gray-50';
    const themeClasses = styling?.theme ? `theme-${styling.theme}` : '';
    return `${baseClasses} ${themeClasses}`;
  };

  return (
    <div className={getStylingClasses()}>
      <div className="text-center">
        <div className="mb-4">
          <svg
            className="mx-auto h-12 w-12 text-gray-400"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 15.5c-.77.833.192 2.5 1.732 2.5z"
            />
          </svg>
        </div>
        
        <h3 className="text-lg font-medium text-gray-900 mb-2">
          Unknown Component Type
        </h3>
        
        <div className="space-y-2 text-sm text-gray-600">
          <p>
            <span className="font-medium">Type:</span> {componentType}
          </p>
          <p>
            <span className="font-medium">Name:</span> {componentName}
          </p>
        </div>

        {props && Object.keys(props).length > 0 && (
          <details className="mt-4 text-left">
            <summary className="cursor-pointer text-sm font-medium text-gray-700 hover:text-gray-900">
              Component Props ({Object.keys(props).length})
            </summary>
            <pre className="mt-2 p-2 bg-gray-100 rounded text-xs overflow-auto">
              {JSON.stringify(props, null, 2)}
            </pre>
          </details>
        )}

        {children && (
          <div className="mt-4 pt-4 border-t border-gray-200">
            <p className="text-sm text-gray-600 mb-2">Rendering children:</p>
            <div className="space-y-2">
              {children}
            </div>
          </div>
        )}

        <div className="mt-4 pt-4 border-t border-gray-200">
          <p className="text-xs text-gray-500">
            This component type is not supported yet. Please check the component configuration or implement the missing component type.
          </p>
        </div>
      </div>
    </div>
  );
};
