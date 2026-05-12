'use client';

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Theme, ThemeContextType, lightTheme, darkTheme } from '@/types/theme';

// Create context
const ThemeContext = createContext<ThemeContextType | null>(null);

// Provider component
export const ThemeProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [themeName, setThemeName] = useState<'light' | 'dark' | 'system'>('system');
  const [resolvedTheme, setResolvedTheme] = useState<'light' | 'dark'>('light');

  // Get system theme preference
  const getSystemTheme = (): 'light' | 'dark' => {
    if (typeof window === 'undefined') return 'light';
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  };

  // Get active theme based on preference
  const getActiveTheme = (preference: 'light' | 'dark' | 'system'): Theme => {
    if (preference === 'system') {
      return getSystemTheme() === 'dark' ? darkTheme : lightTheme;
    }
    return preference === 'dark' ? darkTheme : lightTheme;
  };

  // Update resolved theme when preference or system theme changes
  useEffect(() => {
    const updateResolvedTheme = () => {
      const newResolvedTheme = themeName === 'system' ? getSystemTheme() : themeName;
      setResolvedTheme(newResolvedTheme);
    };

    updateResolvedTheme();

    // Listen for system theme changes
    if (themeName === 'system') {
      const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
      const handleChange = () => updateResolvedTheme();
      
      mediaQuery.addEventListener('change', handleChange);
      return () => mediaQuery.removeEventListener('change', handleChange);
    }
  }, [themeName]);

  // Load saved theme preference
  useEffect(() => {
    const savedTheme = localStorage.getItem('theme') as 'light' | 'dark' | 'system' | null;
    if (savedTheme && ['light', 'dark', 'system'].includes(savedTheme)) {
      setThemeName(savedTheme);
    }
  }, []);

  // Save theme preference
  useEffect(() => {
    localStorage.setItem('theme', themeName);
  }, [themeName]);

  // Apply theme to document
  useEffect(() => {
    const root = document.documentElement;
    const theme = getActiveTheme(themeName);
    
    // Apply CSS variables
    root.style.setProperty('--color-primary-50', theme.colors.primary[50]);
    root.style.setProperty('--color-primary-100', theme.colors.primary[100]);
    root.style.setProperty('--color-primary-200', theme.colors.primary[200]);
    root.style.setProperty('--color-primary-300', theme.colors.primary[300]);
    root.style.setProperty('--color-primary-400', theme.colors.primary[400]);
    root.style.setProperty('--color-primary-500', theme.colors.primary[500]);
    root.style.setProperty('--color-primary-600', theme.colors.primary[600]);
    root.style.setProperty('--color-primary-700', theme.colors.primary[700]);
    root.style.setProperty('--color-primary-800', theme.colors.primary[800]);
    root.style.setProperty('--color-primary-900', theme.colors.primary[900]);
    
    root.style.setProperty('--color-secondary-50', theme.colors.secondary[50]);
    root.style.setProperty('--color-secondary-100', theme.colors.secondary[100]);
    root.style.setProperty('--color-secondary-200', theme.colors.secondary[200]);
    root.style.setProperty('--color-secondary-300', theme.colors.secondary[300]);
    root.style.setProperty('--color-secondary-400', theme.colors.secondary[400]);
    root.style.setProperty('--color-secondary-500', theme.colors.secondary[500]);
    root.style.setProperty('--color-secondary-600', theme.colors.secondary[600]);
    root.style.setProperty('--color-secondary-700', theme.colors.secondary[700]);
    root.style.setProperty('--color-secondary-800', theme.colors.secondary[800]);
    root.style.setProperty('--color-secondary-900', theme.colors.secondary[900]);
    
    root.style.setProperty('--color-gray-50', theme.colors.gray[50]);
    root.style.setProperty('--color-gray-100', theme.colors.gray[100]);
    root.style.setProperty('--color-gray-200', theme.colors.gray[200]);
    root.style.setProperty('--color-gray-300', theme.colors.gray[300]);
    root.style.setProperty('--color-gray-400', theme.colors.gray[400]);
    root.style.setProperty('--color-gray-500', theme.colors.gray[500]);
    root.style.setProperty('--color-gray-600', theme.colors.gray[600]);
    root.style.setProperty('--color-gray-700', theme.colors.gray[700]);
    root.style.setProperty('--color-gray-800', theme.colors.gray[800]);
    root.style.setProperty('--color-gray-900', theme.colors.gray[900]);
    
    root.style.setProperty('--color-success', theme.colors.success);
    root.style.setProperty('--color-warning', theme.colors.warning);
    root.style.setProperty('--color-error', theme.colors.error);
    root.style.setProperty('--color-info', theme.colors.info);
    
    root.style.setProperty('--color-background-primary', theme.colors.background.primary);
    root.style.setProperty('--color-background-secondary', theme.colors.background.secondary);
    root.style.setProperty('--color-background-tertiary', theme.colors.background.tertiary);
    
    root.style.setProperty('--color-surface-primary', theme.colors.surface.primary);
    root.style.setProperty('--color-surface-secondary', theme.colors.surface.secondary);
    root.style.setProperty('--color-surface-elevated', theme.colors.surface.elevated);
    
    root.style.setProperty('--color-text-primary', theme.colors.text.primary);
    root.style.setProperty('--color-text-secondary', theme.colors.text.secondary);
    root.style.setProperty('--color-text-tertiary', theme.colors.text.tertiary);
    root.style.setProperty('--color-text-inverse', theme.colors.text.inverse);
    
    root.style.setProperty('--color-border-primary', theme.colors.border.primary);
    root.style.setProperty('--color-border-secondary', theme.colors.border.secondary);
    root.style.setProperty('--color-border-focus', theme.colors.border.focus);
    
    root.style.setProperty('--shadow-sm', theme.shadows.sm);
    root.style.setProperty('--shadow-md', theme.shadows.md);
    root.style.setProperty('--shadow-lg', theme.shadows.lg);
    root.style.setProperty('--shadow-xl', theme.shadows.xl);
    root.style.setProperty('--shadow-2xl', theme.shadows['2xl']);
    root.style.setProperty('--shadow-inner', theme.shadows.inner);
    
    root.style.setProperty('--font-family-sans', theme.typography.fontFamily.sans.join(', '));
    root.style.setProperty('--font-family-mono', theme.typography.fontFamily.mono.join(', '));
    
    root.style.setProperty('--font-size-xs', theme.typography.fontSize.xs);
    root.style.setProperty('--font-size-sm', theme.typography.fontSize.sm);
    root.style.setProperty('--font-size-base', theme.typography.fontSize.base);
    root.style.setProperty('--font-size-lg', theme.typography.fontSize.lg);
    root.style.setProperty('--font-size-xl', theme.typography.fontSize.xl);
    root.style.setProperty('--font-size-2xl', theme.typography.fontSize['2xl']);
    root.style.setProperty('--font-size-3xl', theme.typography.fontSize['3xl']);
    root.style.setProperty('--font-size-4xl', theme.typography.fontSize['4xl']);
    root.style.setProperty('--font-size-5xl', theme.typography.fontSize['5xl']);
    root.style.setProperty('--font-size-6xl', theme.typography.fontSize['6xl']);
    
    root.style.setProperty('--font-weight-light', theme.typography.fontWeight.light.toString());
    root.style.setProperty('--font-weight-normal', theme.typography.fontWeight.normal.toString());
    root.style.setProperty('--font-weight-medium', theme.typography.fontWeight.medium.toString());
    root.style.setProperty('--font-weight-semibold', theme.typography.fontWeight.semibold.toString());
    root.style.setProperty('--font-weight-bold', theme.typography.fontWeight.bold.toString());
    
    root.style.setProperty('--line-height-tight', theme.typography.lineHeight.tight.toString());
    root.style.setProperty('--line-height-normal', theme.typography.lineHeight.normal.toString());
    root.style.setProperty('--line-height-relaxed', theme.typography.lineHeight.relaxed.toString());
    
    root.style.setProperty('--spacing-xs', theme.spacing.xs);
    root.style.setProperty('--spacing-sm', theme.spacing.sm);
    root.style.setProperty('--spacing-md', theme.spacing.md);
    root.style.setProperty('--spacing-lg', theme.spacing.lg);
    root.style.setProperty('--spacing-xl', theme.spacing.xl);
    root.style.setProperty('--spacing-2xl', theme.spacing['2xl']);
    root.style.setProperty('--spacing-3xl', theme.spacing['3xl']);
    root.style.setProperty('--spacing-4xl', theme.spacing['4xl']);
    
    root.style.setProperty('--border-radius-none', theme.borderRadius.none);
    root.style.setProperty('--border-radius-sm', theme.borderRadius.sm);
    root.style.setProperty('--border-radius-md', theme.borderRadius.md);
    root.style.setProperty('--border-radius-lg', theme.borderRadius.lg);
    root.style.setProperty('--border-radius-xl', theme.borderRadius.xl);
    root.style.setProperty('--border-radius-2xl', theme.borderRadius['2xl']);
    root.style.setProperty('--border-radius-full', theme.borderRadius.full);
    
    root.style.setProperty('--animation-duration-fast', theme.animation.duration.fast);
    root.style.setProperty('--animation-duration-normal', theme.animation.duration.normal);
    root.style.setProperty('--animation-duration-slow', theme.animation.duration.slow);
    
    root.style.setProperty('--animation-easing-ease', theme.animation.easing.ease);
    root.style.setProperty('--animation-easing-ease-in', theme.animation.easing.easeIn);
    root.style.setProperty('--animation-easing-ease-out', theme.animation.easing.easeOut);
    root.style.setProperty('--animation-easing-ease-in-out', theme.animation.easing.easeInOut);
    
    // Set data attribute for CSS targeting
    root.setAttribute('data-theme', resolvedTheme);
  }, [themeName, resolvedTheme]);

  const setTheme = (newTheme: 'light' | 'dark' | 'system') => {
    setThemeName(newTheme);
  };

  const toggleTheme = () => {
    if (themeName === 'light') {
      setTheme('dark');
    } else if (themeName === 'dark') {
      setTheme('system');
    } else {
      setTheme('light');
    }
  };

  const theme = getActiveTheme(themeName);

  const contextValue: ThemeContextType = {
    theme,
    themeName,
    setTheme,
    resolvedTheme,
    toggleTheme,
  };

  return (
    <ThemeContext.Provider value={contextValue}>
      {children}
    </ThemeContext.Provider>
  );
};

// Hook to use theme context
export const useTheme = (): ThemeContextType => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};
