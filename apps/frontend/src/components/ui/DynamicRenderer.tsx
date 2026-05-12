'use client';

import React from 'react';
import { UIComponent } from '@config-app-generator/shared';
import { DynamicForm } from './DynamicForm';
import { DynamicTable } from './DynamicTable';
import { DynamicDashboard } from './DynamicDashboard';
import { FallbackComponent } from './FallbackComponent';

export interface DynamicRendererProps {
  components: UIComponent[];
  className?: string;
  onComponentError?: (componentId: string, error: Error) => void;
}

export const DynamicRenderer: React.FC<DynamicRendererProps> = ({
  components,
  className = '',
  onComponentError,
}) => {
  const renderComponent = (component: UIComponent, index: number) => {
    const { id, type, name, props = {}, children = [], styling = {} } = component;

    // Generate unique key
    const key = `${id}-${index}`;

    // Apply styling classes
    const getStylingClasses = () => {
      const baseClasses = 'transition-all duration-200';
      const themeClasses = styling.theme ? `theme-${styling.theme}` : '';
      const responsiveClasses = styling.responsive ? '' : 'max-w-full';
      
      return `${baseClasses} ${themeClasses} ${responsiveClasses}`;
    };

    // Render children if any
    const renderChildren = () => {
      if (children.length === 0) return null;
      
      return (
        <DynamicRenderer
          components={children.map(childId => ({
            id: childId,
            type: 'component' as const,
            name: childId,
          }))}
        />
      );
    };

    // Component mapping
    switch (type) {
      case 'form':
        return (
          <div key={key} className={getStylingClasses()}>
            <DynamicForm
              id={id}
              name={name}
              props={props}
              styling={styling}
              onError={(error) => onComponentError?.(id, error)}
            >
              {renderChildren()}
            </DynamicForm>
          </div>
        );

      case 'table':
        return (
          <div key={key} className={getStylingClasses()}>
            <DynamicTable
              id={id}
              name={name}
              props={props}
              styling={styling}
              onError={(error) => onComponentError?.(id, error)}
            >
              {renderChildren()}
            </DynamicTable>
          </div>
        );

      case 'dashboard':
        return (
          <div key={key} className={getStylingClasses()}>
            <DynamicDashboard
              id={id}
              name={name}
              props={props}
              styling={styling}
              onError={(error) => onComponentError?.(id, error)}
            >
              {renderChildren()}
            </DynamicDashboard>
          </div>
        );

      case 'page':
        return (
          <main key={key} className={`min-h-screen ${getStylingClasses()}`}>
            <div className="container mx-auto px-4 py-8">
              <h1 className="text-3xl font-bold text-gray-900 mb-6">
                {props.title || name}
              </h1>
              {props.description && (
                <p className="text-lg text-gray-600 mb-8">
                  {props.description}
                </p>
              )}
              {renderChildren()}
            </div>
          </main>
        );

      case 'component':
        return (
          <div key={key} className={getStylingClasses()}>
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">
                {props.title || name}
              </h2>
              {renderChildren()}
            </div>
          </div>
        );

      case 'layout':
        return (
          <div key={key} className={`layout-wrapper ${getStylingClasses()}`}>
            <div className="flex min-h-screen bg-gray-50">
              {/* Sidebar */}
              <div className="w-64 bg-white shadow-sm border-r border-gray-200">
                <div className="p-6">
                  <h2 className="text-lg font-semibold text-gray-900">
                    {props.title || 'Navigation'}
                  </h2>
                </div>
                <nav className="mt-6">
                  {renderChildren()}
                </nav>
              </div>
              
              {/* Main content */}
              <div className="flex-1">
                {renderChildren()}
              </div>
            </div>
          </div>
        );

      default:
        return (
          <FallbackComponent
            key={key}
            componentType={type}
            componentName={name}
            props={props}
            styling={styling}
          >
            {renderChildren()}
          </FallbackComponent>
        );
    }
  };

  return (
    <div className={`dynamic-renderer ${className}`}>
      {components.map((component, index) => renderComponent(component, index))}
    </div>
  );
};
