'use client';

import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react';
import { Notification, ToastConfig, ToastContext as IToastContext } from '@config-app-generator/shared';
import { Toast } from '@/components/ui/Toast';

// Create context
const ToastContext = createContext<IToastContext | null>(null);

// Default toast configuration
const defaultConfig: ToastConfig = {
  position: 'top-right',
  maxToasts: 5,
  duration: 5000,
  showProgress: true,
  pauseOnHover: true,
  closeOnClick: false,
};

// Provider component
export const ToastProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<Notification[]>([]);
  const [config, setConfig] = useState<ToastConfig>(defaultConfig);

  // Add toast notification
  const addToast = useCallback((notificationData: Omit<Notification, 'id' | 'timestamp'>) => {
    const notification: Notification = {
      id: generateToastId(),
      timestamp: new Date().toISOString(),
      ...notificationData,
    };

    setToasts(prevToasts => {
      // Remove oldest toasts if exceeding max limit
      const filteredToasts = prevToasts.length >= config.maxToasts 
        ? prevToasts.slice(-config.maxToasts + 1)
        : prevToasts;
      
      return [...filteredToasts, notification];
    });

    return notification.id;
  }, [config.maxToasts]);

  // Remove toast notification
  const removeToast = useCallback((id: string) => {
    setToasts(prevToasts => prevToasts.filter(toast => toast.id !== id));
  }, []);

  // Clear all toasts
  const clearToasts = useCallback(() => {
    setToasts([]);
  }, []);

  // Update toast configuration
  const updateConfig = useCallback((newConfig: Partial<ToastConfig>) => {
    setConfig(prev => ({ ...prev, ...newConfig }));
  }, []);

  // Convenience methods for different toast types
  const success = useCallback((title: string, message: string, options?: Partial<Omit<Notification, 'id' | 'timestamp' | 'type' | 'title' | 'message'>>) => {
    return addToast({
      type: 'success',
      title,
      message,
      ...options,
    });
  }, [addToast]);

  const error = useCallback((title: string, message: string, options?: Partial<Omit<Notification, 'id' | 'timestamp' | 'type' | 'title' | 'message'>>) => {
    return addToast({
      type: 'error',
      title,
      message,
      ...options,
    });
  }, [addToast]);

  const warning = useCallback((title: string, message: string, options?: Partial<Omit<Notification, 'id' | 'timestamp' | 'type' | 'title' | 'message'>>) => {
    return addToast({
      type: 'warning',
      title,
      message,
      ...options,
    });
  }, [addToast]);

  const info = useCallback((title: string, message: string, options?: Partial<Omit<Notification, 'id' | 'timestamp' | 'type' | 'title' | 'message'>>) => {
    return addToast({
      type: 'info',
      title,
      message,
      ...options,
    });
  }, [addToast]);

  const contextValue: IToastContext = {
    toasts,
    addToast,
    removeToast,
    clearToasts,
    config,
    updateConfig,
    // Convenience methods
    success,
    error,
    warning,
    info,
  };

  return (
    <ToastContext.Provider value={contextValue}>
      {children}
      
      {/* Render toasts */}
      <div className="fixed z-50 pointer-events-none">
        {toasts.map(toast => (
          <Toast
            key={toast.id}
            notification={toast}
            onClose={removeToast}
            position={config.position}
            showProgress={config.showProgress}
            pauseOnHover={config.pauseOnHover}
            closeOnClick={config.closeOnClick}
          />
        ))}
      </div>
    </ToastContext.Provider>
  );
};

// Hook to use toast context
export const useToast = (): IToastContext => {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
};

// Hook for convenience methods
export const useToastNotifications = () => {
  const { success, error, warning, info, addToast } = useToast();

  return {
    success,
    error,
    warning,
    info,
    addToast,
  };
};

// Generate unique toast ID
function generateToastId(): string {
  return `toast_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}
