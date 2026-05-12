'use client';

import React, { useState } from 'react';
import { useTheme } from '@/contexts/ThemeContext';
import { useTranslation } from '@/contexts/LocalizationContext';

interface SidebarItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  href: string;
  badge?: string;
  active?: boolean;
}

interface SidebarProps {
  isOpen?: boolean;
  onToggle?: () => void;
  currentPath?: string;
}

export const Sidebar: React.FC<SidebarProps> = ({ 
  isOpen = true, 
  onToggle, 
  currentPath = '/' 
}) => {
  const { theme, resolvedTheme } = useTheme();
  const t = useTranslation('navigation');
  const [isCollapsed, setIsCollapsed] = useState(false);

  const sidebarItems: SidebarItem[] = [
    {
      id: 'dashboard',
      label: t('dashboard'),
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
        </svg>
      ),
      href: '/dashboard',
      active: currentPath === '/dashboard',
    },
    {
      id: 'demo',
      label: t('demo'),
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
        </svg>
      ),
      href: '/demo',
      active: currentPath === '/demo',
    },
    {
      id: 'csv-import',
      label: t('csvImport'),
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
        </svg>
      ),
      href: '/csv-import',
      active: currentPath === '/csv-import',
      badge: 'New',
    },
    {
      id: 'notifications',
      label: 'Notifications',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
        </svg>
      ),
      href: '/notifications',
      active: currentPath === '/notifications',
      badge: '3',
    },
    {
      id: 'settings',
      label: t('settings'),
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
      ),
      href: '/settings',
      active: currentPath === '/settings',
    },
  ];

  const handleItemClick = (href: string) => {
    window.location.href = href;
  };

  const sidebarStyles = {
    backgroundColor: theme.colors.surface.primary,
    borderColor: theme.colors.border.primary,
    boxShadow: isOpen ? theme.shadows.lg : 'none',
    transition: `all ${theme.animation.duration.normal} ${theme.animation.easing.ease}`,
  };

  const itemStyles = (active: boolean) => ({
    backgroundColor: active ? theme.colors.primary[50] : 'transparent',
    color: active ? theme.colors.primary[600] : theme.colors.text.secondary,
    borderLeft: active ? `3px solid ${theme.colors.primary[600]}` : '3px solid transparent',
    transition: `all ${theme.animation.duration.fast} ${theme.animation.easing.ease}`,
  });

  const iconStyles = (active: boolean) => ({
    color: active ? theme.colors.primary[600] : theme.colors.text.tertiary,
  });

  return (
    <div
      className={`fixed left-0 top-0 h-full z-40 transition-all duration-300 ease-in-out ${
        isOpen ? 'w-64' : isCollapsed ? 'w-16' : 'w-0'
      } ${!isOpen && !isCollapsed ? 'overflow-hidden' : ''}`}
      style={sidebarStyles}
    >
      {/* Sidebar Header */}
      <div className="flex items-center justify-between p-4 border-b" style={{ borderColor: theme.colors.border.primary }}>
        {!isCollapsed && (
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ backgroundColor: theme.colors.primary[600] }}>
              <span className="text-white font-bold text-sm">CA</span>
            </div>
            <span className="font-semibold" style={{ color: theme.colors.text.primary }}>
              Config App
            </span>
          </div>
        )}
        
        <button
          onClick={() => {
            if (isOpen) {
              setIsCollapsed(!isCollapsed);
            } else if (onToggle) {
              onToggle();
            }
          }}
          className="p-1 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
          style={{ color: theme.colors.text.secondary }}
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 space-y-1">
        {sidebarItems.map((item) => (
          <button
            key={item.id}
            onClick={() => handleItemClick(item.href)}
            className={`w-full flex items-center space-x-3 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
              item.active ? 'bg-blue-50 text-blue-600' : 'text-gray-600 hover:bg-gray-50'
            }`}
            style={itemStyles(item.active)}
          >
            <div style={iconStyles(item.active)}>
              {item.icon}
            </div>
            
            {!isCollapsed && (
              <>
                <span className="flex-1 text-left">{item.label}</span>
                
                {item.badge && (
                  <span
                    className={`px-2 py-1 text-xs rounded-full ${
                      item.active ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-600'
                    }`}
                    style={{
                      backgroundColor: item.active ? theme.colors.primary[600] : theme.colors.gray[200],
                      color: item.active ? theme.colors.text.inverse : theme.colors.text.secondary,
                    }}
                  >
                    {item.badge}
                  </span>
                )}
              </>
            )}
          </button>
        ))}
      </nav>

      {/* Sidebar Footer */}
      <div className="p-4 border-t" style={{ borderColor: theme.colors.border.primary }}>
        {!isCollapsed && (
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 rounded-full bg-gradient-to-r from-blue-500 to-purple-600"></div>
            <div className="flex-1">
              <div className="text-sm font-medium" style={{ color: theme.colors.text.primary }}>
                John Doe
              </div>
              <div className="text-xs" style={{ color: theme.colors.text.tertiary }}>
                john@example.com
              </div>
            </div>
          </div>
        )}
        
        {isCollapsed && (
          <div className="w-8 h-8 rounded-full bg-gradient-to-r from-blue-500 to-purple-600 mx-auto"></div>
        )}
      </div>

      {/* Mobile Overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-30 lg:hidden"
          onClick={onToggle}
        />
      )}
    </div>
  );
};
