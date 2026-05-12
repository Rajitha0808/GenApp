'use client';

import React, { useState, useEffect } from 'react';
import { TableField } from '@config-app-generator/shared';

export interface DynamicFormProps {
  id: string;
  name: string;
  props?: {
    table?: string;
    fields?: TableField[];
    action?: string;
    method?: 'POST' | 'PUT' | 'PATCH';
    initialData?: Record<string, any>;
    redirectAfterSubmit?: string;
  };
  styling?: {
    theme?: string;
    responsive?: boolean;
    custom?: Record<string, any>;
  };
  onError?: (error: Error) => void;
  children?: React.ReactNode;
}

export interface FormField {
  name: string;
  label: string;
  type: string;
  required: boolean;
  placeholder?: string;
  options?: string[];
  validation?: {
    min?: number;
    max?: number;
    pattern?: string;
  };
}

export const DynamicForm: React.FC<DynamicFormProps> = ({
  id,
  name,
  props = {},
  styling,
  onError,
  children,
}) => {
  const [formData, setFormData] = useState<Record<string, any>>(props.initialData || {});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [tableSchema, setTableSchema] = useState<TableField[]>([]);
  const [fetchError, setFetchError] = useState<string | null>(null);

  // Fetch table schema if not provided
  useEffect(() => {
    if (props.table && !props.fields) {
      fetchTableSchema();
    } else if (props.fields) {
      setTableSchema(props.fields);
    }
  }, [props.table, props.fields]);

  const fetchTableSchema = async () => {
    if (!props.table) return;

    try {
      const response = await fetch(`/api/dynamic/tables/${props.table}`);
      if (!response.ok) {
        throw new Error('Failed to fetch table schema');
      }
      
      const data = await response.json();
      if (data.success && data.data.table) {
        setTableSchema(data.data.table.fields);
      } else {
        throw new Error(data.error?.message || 'Invalid table schema response');
      }
    } catch (error) {
      console.error('Error fetching table schema:', error);
      setFetchError(error instanceof Error ? error.message : 'Unknown error');
      onError?.(error instanceof Error ? error : new Error('Schema fetch error'));
    }
  };

  const generateFormFields = (): FormField[] => {
    return tableSchema.map(field => ({
      name: field.name,
      label: field.name.charAt(0).toUpperCase() + field.name.slice(1).replace(/([A-Z])/g, ' $1'),
      type: mapFieldTypeToInputType(field.type),
      required: field.required,
      placeholder: `Enter ${field.name}`,
      options: field.type === 'boolean' ? ['true', 'false'] : undefined,
    }));
  };

  const mapFieldTypeToInputType = (fieldType: string): string => {
    switch (fieldType.toLowerCase()) {
      case 'string':
      case 'text':
        return 'text';
      case 'number':
      case 'integer':
        return 'number';
      case 'boolean':
        return 'select';
      case 'date':
      case 'datetime':
        return 'datetime-local';
      case 'email':
        return 'email';
      case 'url':
        return 'url';
      case 'json':
        return 'textarea';
      default:
        return 'text';
    }
  };

  const validateField = (field: FormField, value: any): string | null => {
    if (field.required && (!value || value.toString().trim() === '')) {
      return `${field.label} is required`;
    }

    if (field.type === 'email' && value) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(value)) {
        return 'Please enter a valid email address';
      }
    }

    if (field.type === 'number' && value) {
      const num = Number(value);
      if (isNaN(num)) {
        return 'Please enter a valid number';
      }
      if (field.validation?.min && num < field.validation.min) {
        return `Minimum value is ${field.validation.min}`;
      }
      if (field.validation?.max && num > field.validation.max) {
        return `Maximum value is ${field.validation.max}`;
      }
    }

    return null;
  };

  const handleInputChange = (fieldName: string, value: any) => {
    setFormData(prev => ({ ...prev, [fieldName]: value }));
    
    // Clear error for this field when user starts typing
    if (errors[fieldName]) {
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[fieldName];
        return newErrors;
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate all fields
    const formFields = generateFormFields();
    const newErrors: Record<string, string> = {};
    
    formFields.forEach(field => {
      const error = validateField(field, formData[field.name]);
      if (error) {
        newErrors[field.name] = error;
      }
    });

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setIsLoading(true);
    setErrors({});

    try {
      const apiUrl = props.table ? `/api/${props.table}` : '/api/submit';
      const method = props.method || 'POST';
      
      const response = await fetch(apiUrl, {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error?.message || `HTTP ${response.status}: ${response.statusText}`);
      }

      const result = await response.json();
      
      if (result.success) {
        setIsSubmitted(true);
        
        // Redirect if specified
        if (props.redirectAfterSubmit) {
          window.location.href = props.redirectAfterSubmit;
        }
      } else {
        throw new Error(result.error?.message || 'Form submission failed');
      }
    } catch (error) {
      console.error('Form submission error:', error);
      onError?.(error instanceof Error ? error : new Error('Submission error'));
      setErrors({ submit: error instanceof Error ? error.message : 'Submission failed' });
    } finally {
      setIsLoading(false);
    }
  };

  const renderField = (field: FormField) => {
    const value = formData[field.name] || '';
    const error = errors[field.name];

    const baseInputClasses = `
      w-full px-3 py-2 border rounded-md shadow-sm
      focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500
      ${error ? 'border-red-300 focus:ring-red-500 focus:border-red-500' : 'border-gray-300'}
      ${isLoading ? 'bg-gray-100 cursor-not-allowed' : 'bg-white'}
    `;

    switch (field.type) {
      case 'select':
        return (
          <select
            id={field.name}
            value={value}
            onChange={(e) => handleInputChange(field.name, e.target.value)}
            disabled={isLoading}
            className={baseInputClasses}
          >
            <option value="">Select {field.label}</option>
            {field.options?.map(option => (
              <option key={option} value={option}>
                {option.charAt(0).toUpperCase() + option.slice(1)}
              </option>
            ))}
          </select>
        );

      case 'textarea':
        return (
          <textarea
            id={field.name}
            value={value}
            onChange={(e) => handleInputChange(field.name, e.target.value)}
            disabled={isLoading}
            placeholder={field.placeholder}
            rows={4}
            className={baseInputClasses}
          />
        );

      case 'checkbox':
        return (
          <div className="flex items-center">
            <input
              id={field.name}
              type="checkbox"
              checked={value}
              onChange={(e) => handleInputChange(field.name, e.target.checked)}
              disabled={isLoading}
              className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
            />
            <label htmlFor={field.name} className="ml-2 block text-sm text-gray-900">
              {field.label}
            </label>
          </div>
        );

      default:
        return (
          <input
            id={field.name}
            type={field.type}
            value={value}
            onChange={(e) => handleInputChange(field.name, e.target.value)}
            disabled={isLoading}
            placeholder={field.placeholder}
            className={baseInputClasses}
          />
        );
    }
  };

  if (fetchError) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-md p-4">
        <div className="flex">
          <div className="flex-shrink-0">
            <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
            </svg>
          </div>
          <div className="ml-3">
            <h3 className="text-sm font-medium text-red-800">Error loading form</h3>
            <p className="mt-1 text-sm text-red-700">{fetchError}</p>
          </div>
        </div>
      </div>
    );
  }

  if (isSubmitted) {
    return (
      <div className="bg-green-50 border border-green-200 rounded-md p-4">
        <div className="flex">
          <div className="flex-shrink-0">
            <svg className="h-5 w-5 text-green-400" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
            </svg>
          </div>
          <div className="ml-3">
            <h3 className="text-sm font-medium text-green-800">Form submitted successfully!</h3>
            <p className="mt-1 text-sm text-green-700">Your data has been saved.</p>
          </div>
        </div>
      </div>
    );
  }

  const formFields = generateFormFields();

  return (
    <div className="bg-white shadow-sm rounded-lg border border-gray-200">
      <div className="px-4 py-5 sm:p-6">
        {props.props?.title && (
          <h3 className="text-lg font-medium text-gray-900 mb-4">
            {props.props.title}
          </h3>
        )}
        
        {props.props?.description && (
          <p className="text-sm text-gray-600 mb-4">
            {props.props.description}
          </p>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {formFields.map(field => (
            <div key={field.name}>
              {field.type !== 'checkbox' && (
                <label htmlFor={field.name} className="block text-sm font-medium text-gray-700 mb-1">
                  {field.label}
                  {field.required && <span className="text-red-500 ml-1">*</span>}
                </label>
              )}
              
              {renderField(field)}
              
              {error && (
                <p className="mt-1 text-sm text-red-600">{error}</p>
              )}
            </div>
          ))}

          {errors.submit && (
            <div className="bg-red-50 border border-red-200 rounded-md p-3">
              <p className="text-sm text-red-800">{errors.submit}</p>
            </div>
          )}

          <div className="flex justify-end space-x-3">
            <button
              type="button"
              onClick={() => {
                setFormData(props.initialData || {});
                setErrors({});
              }}
              disabled={isLoading}
              className="px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500"
            >
              Reset
            </button>
            
            <button
              type="submit"
              disabled={isLoading}
              className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <span className="flex items-center">
                  <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V8c0-2.15 0-4 0-5.5"></path>
                  </svg>
                  Submitting...
                </span>
              ) : (
                props.action || 'Submit'
              )}
            </button>
          </div>
        </form>

        {children}
      </div>
    </div>
  );
};
