'use client';

import React from 'react';
import { useTheme } from '@/contexts/ThemeContext';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  padding?: 'none' | 'sm' | 'md' | 'lg' | 'xl';
  shadow?: 'none' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  rounded?: 'none' | 'sm' | 'md' | 'lg' | 'xl' | '2xl' | 'full';
  border?: boolean;
  hover?: boolean;
  onClick?: () => void;
}

interface CardHeaderProps {
  children: React.ReactNode;
  className?: string;
  padding?: 'none' | 'sm' | 'md' | 'lg' | 'xl';
  border?: boolean;
}

interface CardBodyProps {
  children: React.ReactNode;
  className?: string;
  padding?: 'none' | 'sm' | 'md' | 'lg' | 'xl';
}

interface CardFooterProps {
  children: React.ReactNode;
  className?: string;
  padding?: 'none' | 'sm' | 'md' | 'lg' | 'xl';
  border?: boolean;
}

export const Card: React.FC<CardProps> = ({
  children,
  className = '',
  padding = 'md',
  shadow = 'md',
  rounded = 'lg',
  border = true,
  hover = false,
  onClick,
}) => {
  const { theme } = useTheme();

  const getPadding = () => {
    switch (padding) {
      case 'none': return 'p-0';
      case 'sm': return 'p-3';
      case 'md': return 'p-4';
      case 'lg': return 'p-6';
      case 'xl': return 'p-8';
      default: return 'p-4';
    }
  };

  const getShadow = () => {
    switch (shadow) {
      case 'none': return 'shadow-none';
      case 'sm': return 'shadow-sm';
      case 'md': return 'shadow-md';
      case 'lg': return 'shadow-lg';
      case 'xl': return 'shadow-xl';
      case '2xl': return 'shadow-2xl';
      default: return 'shadow-md';
    }
  };

  const getRounded = () => {
    switch (rounded) {
      case 'none': return 'rounded-none';
      case 'sm': return 'rounded-sm';
      case 'md': return 'rounded-md';
      case 'lg': return 'rounded-lg';
      case 'xl': return 'rounded-xl';
      case '2xl': return 'rounded-2xl';
      case 'full': return 'rounded-full';
      default: return 'rounded-lg';
    }
  };

  const cardStyles = {
    backgroundColor: theme.colors.surface.primary,
    borderColor: border ? theme.colors.border.primary : 'transparent',
    borderWidth: border ? '1px' : '0',
    borderStyle: border ? 'solid' : 'none',
    transition: `all ${theme.animation.duration.normal} ${theme.animation.easing.ease}`,
    cursor: onClick ? 'pointer' : 'default',
  };

  const hoverStyles = hover ? {
    '&:hover': {
      transform: 'translateY(-2px)',
      boxShadow: theme.shadows.xl,
    },
  } : {};

  return (
    <div
      className={`${getPadding()} ${getShadow()} ${getRounded()} ${className} ${
        hover ? 'hover:transform hover:-translate-y-1' : ''
      } ${onClick ? 'cursor-pointer' : ''} transition-all duration-200`}
      style={cardStyles}
      onClick={onClick}
    >
      {children}
    </div>
  );
};

export const CardHeader: React.FC<CardHeaderProps> = ({
  children,
  className = '',
  padding = 'md',
  border = true,
}) => {
  const { theme } = useTheme();

  const getPadding = () => {
    switch (padding) {
      case 'none': return 'p-0';
      case 'sm': return 'p-3';
      case 'md': return 'p-4 pb-2';
      case 'lg': return 'p-6 pb-3';
      case 'xl': return 'p-8 pb-4';
      default: return 'p-4 pb-2';
    }
  };

  const headerStyles = {
    borderBottom: border ? `1px solid ${theme.colors.border.primary}` : 'none',
  };

  return (
    <div
      className={`${getPadding()} ${className}`}
      style={headerStyles}
    >
      {children}
    </div>
  );
};

export const CardBody: React.FC<CardBodyProps> = ({
  children,
  className = '',
  padding = 'md',
}) => {
  const getPadding = () => {
    switch (padding) {
      case 'none': return 'p-0';
      case 'sm': return 'p-3';
      case 'md': return 'p-4 pt-0';
      case 'lg': return 'p-6 pt-0';
      case 'xl': return 'p-8 pt-0';
      default: return 'p-4 pt-0';
    }
  };

  return (
    <div className={`${getPadding()} ${className}`}>
      {children}
    </div>
  );
};

export const CardFooter: React.FC<CardFooterProps> = ({
  children,
  className = '',
  padding = 'md',
  border = true,
}) => {
  const { theme } = useTheme();

  const getPadding = () => {
    switch (padding) {
      case 'none': return 'p-0';
      case 'sm': return 'p-3 pt-2';
      case 'md': return 'p-4 pt-2';
      case 'lg': return 'p-6 pt-3';
      case 'xl': return 'p-8 pt-4';
      default: return 'p-4 pt-2';
    }
  };

  const footerStyles = {
    borderTop: border ? `1px solid ${theme.colors.border.primary}` : 'none',
  };

  return (
    <div
      className={`${getPadding()} ${className}`}
      style={footerStyles}
    >
      {children}
    </div>
  );
};

// Combined card components for convenience
Card.Header = CardHeader;
Card.Body = CardBody;
Card.Footer = CardFooter;
