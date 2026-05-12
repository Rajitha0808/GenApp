'use client';

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { 
  LocalizationConfig, 
  LanguageConfig, 
  TranslationNamespace, 
  TranslationOptions,
  LocalizationContext as ILocalizationContext
} from '@config-app-generator/shared';

// Default localization configuration
const defaultConfig: LocalizationConfig = {
  defaultLanguage: 'en',
  supportedLanguages: [
    {
      code: 'en',
      name: 'English',
      nativeName: 'English',
      flag: '🇺🇸',
      rtl: false,
      dateFormat: 'MM/DD/YYYY',
      timeFormat: '12h',
      currency: 'USD',
      numberFormat: {
        decimal: '.',
        thousands: ',',
      },
    },
    {
      code: 'es',
      name: 'Spanish',
      nativeName: 'Español',
      flag: '🇪🇸',
      rtl: false,
      dateFormat: 'DD/MM/YYYY',
      timeFormat: '24h',
      currency: 'EUR',
      numberFormat: {
        decimal: ',',
        thousands: '.',
      },
    },
  ],
  fallbackLanguage: 'en',
  enableAutoDetect: true,
  enableLocalStorage: true,
  enableCookieStorage: false,
  cookieName: 'locale',
  storageKey: 'app-language',
};

// Create context
const LocalizationContext = createContext<ILocalizationContext | null>(null);

// Provider component
export const LocalizationProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [currentLanguage, setCurrentLanguage] = useState<string>(defaultConfig.defaultLanguage);
  const [isInitialized, setIsInitialized] = useState(false);

  // Initialize localization
  useEffect(() => {
    const initializeLocalization = async () => {
      try {
        // Detect user's preferred language
        const detectedLanguage = detectBrowserLanguage();
        
        // Try to get stored preference
        const storedLanguage = localStorage.getItem(defaultConfig.storageKey);
        
        const language = storedLanguage || detectedLanguage || defaultConfig.defaultLanguage;
        
        // Load translations for the detected language
        await loadTranslations(language);
        setCurrentLanguage(language);
        setIsInitialized(true);
      } catch (error) {
        console.error('Failed to initialize localization:', error);
        setIsInitialized(true);
      }
    };

    initializeLocalization();
  }, []);

  // Detect browser language
  const detectBrowserLanguage = (): string => {
    if (typeof window === 'undefined') return defaultConfig.defaultLanguage;
    
    const browserLanguage = navigator.language || (navigator as any).userLanguage;
    const languageCode = browserLanguage.split('-')[0];
    
    // Check if supported
    const isSupported = defaultConfig.supportedLanguages.some(lang => lang.code === languageCode);
    
    return isSupported ? languageCode : defaultConfig.defaultLanguage;
  };

  // Load translations for a language
  const loadTranslations = async (languageCode: string): Promise<void> => {
    try {
      // In a real implementation, this would load from API or files
      // For now, we'll use the default translations from the shared package
      console.log(`Loading translations for ${languageCode}`);
    } catch (error) {
      console.error(`Failed to load translations for ${languageCode}:`, error);
    }
  };

  // Get translation function
  const t = (key: string, options?: TranslationOptions): string => {
    if (!isInitialized) return key;

    const namespace = options?.ns || 'common';
    
    // Simple translation lookup (in production, use a proper i18n library)
    const translations: Record<string, Record<string, string>> = {
      en: {
        common: {
          'app.name': 'Config App Generator',
          'app.description': 'Generate applications from configuration',
          'button.save': 'Save',
          'button.cancel': 'Cancel',
          'button.delete': 'Delete',
          'button.edit': 'Edit',
          'button.create': 'Create',
          'button.submit': 'Submit',
          'button.reset': 'Reset',
          'button.close': 'Close',
          'button.back': 'Back',
          'button.next': 'Next',
          'button.loading': 'Loading...',
          'button.search': 'Search',
          'button.filter': 'Filter',
          'button.export': 'Export',
          'button.import': 'Import',
          'error.required': 'This field is required',
          'error.invalid': 'Invalid input',
          'error.network': 'Network error occurred',
          'error.unknown': 'An unknown error occurred',
          'success.saved': 'Saved successfully',
          'success.created': 'Created successfully',
          'success.updated': 'Updated successfully',
          'success.deleted': 'Deleted successfully',
        },
        auth: {
          'login.title': 'Sign In',
          'login.subtitle': 'Welcome back! Please sign in to your account.',
          'login.email': 'Email address',
          'login.password': 'Password',
          'login.remember': 'Remember me',
          'login.forgot': 'Forgot password?',
          'login.button': 'Sign In',
          'login.noAccount': "Don't have an account?",
          'login.signUp': 'Sign up',
          'signup.title': 'Create Account',
          'signup.subtitle': 'Create your account to get started.',
          'signup.name': 'Full name',
          'signup.email': 'Email address',
          'signup.password': 'Password',
          'signup.confirmPassword': 'Confirm password',
          'signup.button': 'Create Account',
          'signup.hasAccount': 'Already have an account?',
          'signup.signIn': 'Sign in',
          'logout.title': 'Sign Out',
          'logout.message': 'Are you sure you want to sign out?',
          'logout.button': 'Sign Out',
        },
        dashboard: {
          'title': 'Dashboard',
          'subtitle': 'Welcome to your dashboard',
          'widgets.stats': 'Statistics',
          'widgets.recent': 'Recent Activity',
          'widgets.charts': 'Charts',
          'noData': 'No data available',
          'refresh': 'Refresh',
        },
        forms: {
          'title': 'Form',
          'required': 'Required',
          'optional': 'Optional',
          'validation.required': 'This field is required',
          'validation.email': 'Please enter a valid email address',
          'validation.minLength': 'Must be at least {{count}} characters',
          'validation.maxLength': 'Must be no more than {{count}} characters',
          'validation.pattern': 'Please match the required format',
        },
        tables: {
          'title': 'Table',
          'noData': 'No data available',
          'search.placeholder': 'Search...',
          'filter.placeholder': 'Filter...',
          'pagination.previous': 'Previous',
          'pagination.next': 'Next',
          'pagination.showing': 'Showing {{start}} to {{end}} of {{total}} results',
          'actions.view': 'View',
          'actions.edit': 'Edit',
          'actions.delete': 'Delete',
        },
        csv: {
          'upload.title': 'Upload CSV File',
          'upload.subtitle': 'Select a CSV file to import data into your database',
          'upload.dragText': 'Drop your CSV file here, or click to browse',
          'upload.acceptedFormats': 'CSV files up to 50MB',
          'mapping.title': 'Map CSV Fields to Table Columns',
          'mapping.targetTable': 'Target Table',
          'mapping.csvPreview': 'CSV Preview',
          'mapping.fieldMappings': 'Field Mappings',
          'mapping.csvColumn': 'CSV Column',
          'mapping.tableField': 'Table Field',
          'mapping.type': 'Type',
          'mapping.required': 'Required',
          'mapping.optional': 'Optional',
          'preview.title': 'Import Preview',
          'preview.totalRows': 'Total Rows',
          'preview.willImport': 'Will Import',
          'preview.willFail': 'Will Fail',
          'preview.duplicates': 'Duplicates',
          'import.title': 'Importing Data',
          'import.subtitle': 'Please wait while we import your data...',
          'import.complete': 'Import Completed',
          'import.completedWithIssues': 'Import Completed with Issues',
          'import.totalRows': 'Total Rows',
          'import.imported': 'Imported',
          'import.failed': 'Failed',
          'import.duplicates': 'Duplicates',
          'import.errors': 'Import Errors',
          'import.warnings': 'Warnings',
        },
        errors: {
          '404.title': 'Page Not Found',
          '404.message': 'The page you are looking for does not exist.',
          '500.title': 'Server Error',
          '500.message': 'Something went wrong on our end. Please try again later.',
          'network.title': 'Network Error',
          'network.message': 'Please check your internet connection and try again.',
          'validation.title': 'Validation Error',
          'validation.message': 'Please check your input and try again.',
        },
        navigation: {
          'home': 'Home',
          'dashboard': 'Dashboard',
          'demo': 'Demo',
          'csvImport': 'CSV Import',
          'settings': 'Settings',
          'profile': 'Profile',
          'logout': 'Logout',
        },
        settings: {
          'title': 'Settings',
          'language.title': 'Language',
          'language.subtitle': 'Choose your preferred language',
          'theme.title': 'Theme',
          'theme.light': 'Light',
          'theme.dark': 'Dark',
          'theme.system': 'System',
        },
      },
      es: {
        common: {
          'app.name': 'Generador de Config App',
          'app.description': 'Genera aplicaciones desde configuración',
          'button.save': 'Guardar',
          'button.cancel': 'Cancelar',
          'button.delete': 'Eliminar',
          'button.edit': 'Editar',
          'button.create': 'Crear',
          'button.submit': 'Enviar',
          'button.reset': 'Restablecer',
          'button.close': 'Cerrar',
          'button.back': 'Atrás',
          'button.next': 'Siguiente',
          'button.loading': 'Cargando...',
          'button.search': 'Buscar',
          'button.filter': 'Filtrar',
          'button.export': 'Exportar',
          'button.import': 'Importar',
          'error.required': 'Este campo es obligatorio',
          'error.invalid': 'Entrada inválida',
          'error.network': 'Ocurrió un error de red',
          'error.unknown': 'Ocurrió un error desconocido',
          'success.saved': 'Guardado exitosamente',
          'success.created': 'Creado exitosamente',
          'success.updated': 'Actualizado exitosamente',
          'success.deleted': 'Eliminado exitosamente',
        },
        auth: {
          'login.title': 'Iniciar Sesión',
          'login.subtitle': '¡Bienvenido de nuevo! Por favor inicia sesión en tu cuenta.',
          'login.email': 'Correo electrónico',
          'login.password': 'Contraseña',
          'login.remember': 'Recordarme',
          'login.forgot': '¿Olvidaste tu contraseña?',
          'login.button': 'Iniciar Sesión',
          'login.noAccount': '¿No tienes una cuenta?',
          'login.signUp': 'Regístrate',
          'signup.title': 'Crear Cuenta',
          'signup.subtitle': 'Crea tu cuenta para comenzar.',
          'signup.name': 'Nombre completo',
          'signup.email': 'Correo electrónico',
          'signup.password': 'Contraseña',
          'signup.confirmPassword': 'Confirmar contraseña',
          'signup.button': 'Crear Cuenta',
          'signup.hasAccount': '¿Ya tienes una cuenta?',
          'signup.signIn': 'Iniciar sesión',
          'logout.title': 'Cerrar Sesión',
          'logout.message': '¿Estás seguro de que quieres cerrar sesión?',
          'logout.button': 'Cerrar Sesión',
        },
        dashboard: {
          'title': 'Panel de Control',
          'subtitle': 'Bienvenido a tu panel de control',
          'widgets.stats': 'Estadísticas',
          'widgets.recent': 'Actividad Reciente',
          'widgets.charts': 'Gráficos',
          'noData': 'No hay datos disponibles',
          'refresh': 'Actualizar',
        },
        forms: {
          'title': 'Formulario',
          'required': 'Obligatorio',
          'optional': 'Opcional',
          'validation.required': 'Este campo es obligatorio',
          'validation.email': 'Por favor ingresa un correo electrónico válido',
          'validation.minLength': 'Debe tener al menos {{count}} caracteres',
          'validation.maxLength': 'No debe tener más de {{count}} caracteres',
          'validation.pattern': 'Por favor coincide con el formato requerido',
        },
        tables: {
          'title': 'Tabla',
          'noData': 'No hay datos disponibles',
          'search.placeholder': 'Buscar...',
          'filter.placeholder': 'Filtrar...',
          'pagination.previous': 'Anterior',
          'pagination.next': 'Siguiente',
          'pagination.showing': 'Mostrando {{start}} a {{end}} de {{total}} resultados',
          'actions.view': 'Ver',
          'actions.edit': 'Editar',
          'actions.delete': 'Eliminar',
        },
        csv: {
          'upload.title': 'Subir Archivo CSV',
          'upload.subtitle': 'Selecciona un archivo CSV para importar datos a tu base de datos',
          'upload.dragText': 'Suelta tu archivo CSV aquí, o haz clic para explorar',
          'upload.acceptedFormats': 'Archivos CSV hasta 50MB',
          'mapping.title': 'Mapear Campos CSV a Columnas de Tabla',
          'mapping.targetTable': 'Tabla Destino',
          'mapping.csvPreview': 'Vista Previa CSV',
          'mapping.fieldMappings': 'Mapeo de Campos',
          'mapping.csvColumn': 'Columna CSV',
          'mapping.tableField': 'Campo de Tabla',
          'mapping.type': 'Tipo',
          'mapping.required': 'Obligatorio',
          'mapping.optional': 'Opcional',
          'preview.title': 'Vista Previa de Importación',
          'preview.totalRows': 'Total de Filas',
          'preview.willImport': 'Se Importará',
          'preview.willFail': 'Fallará',
          'preview.duplicates': 'Duplicados',
          'import.title': 'Importando Datos',
          'import.subtitle': 'Por favor espera mientras importamos tus datos...',
          'import.complete': 'Importación Completada',
          'import.completedWithIssues': 'Importación Completada con Problemas',
          'import.totalRows': 'Total de Filas',
          'import.imported': 'Importados',
          'import.failed': 'Fallidos',
          'import.duplicates': 'Duplicados',
          'import.errors': 'Errores de Importación',
          'import.warnings': 'Advertencias',
        },
        errors: {
          '404.title': 'Página No Encontrada',
          '404.message': 'La página que buscas no existe.',
          '500.title': 'Error del Servidor',
          '500.message': 'Algo salió mal de nuestro lado. Por favor intenta más tarde.',
          'network.title': 'Error de Red',
          'network.message': 'Por favor verifica tu conexión a internet e intenta de nuevo.',
          'validation.title': 'Error de Validación',
          'validation.message': 'Por favor verifica tu entrada e intenta de nuevo.',
        },
        navigation: {
          'home': 'Inicio',
          'dashboard': 'Panel de Control',
          'demo': 'Demostración',
          'csvImport': 'Importación CSV',
          'settings': 'Configuración',
          'profile': 'Perfil',
          'logout': 'Cerrar Sesión',
        },
        settings: {
          'title': 'Configuración',
          'language.title': 'Idioma',
          'language.subtitle': 'Elige tu idioma preferido',
          'theme.title': 'Tema',
          'theme.light': 'Claro',
          'theme.dark': 'Oscuro',
          'theme.system': 'Sistema',
        },
      },
    };

    const languageTranslations = translations[languageCode];
    if (languageTranslations) {
      const namespaceTranslations = languageTranslations[namespace];
      if (namespaceTranslations && namespaceTranslations[key]) {
        return interpolate(namespaceTranslations[key], options?.params);
      }
    }

    // Fallback to English
    const fallbackTranslations = translations[defaultConfig.fallbackLanguage];
    if (fallbackTranslations) {
      const fallbackNamespaceTranslations = fallbackTranslations[namespace];
      if (fallbackNamespaceTranslations && fallbackNamespaceTranslations[key]) {
        return interpolate(fallbackNamespaceTranslations[key], options?.params);
      }
    }

    return options?.defaultValue || key;
  };

  // Interpolate parameters
  const interpolate = (text: string, params?: Record<string, any>): string => {
    if (!params) return text;
    return text.replace(/\{\{(\w+)\}\}/g, (match, key) => {
      return params[key] !== undefined ? String(params[key]) : match;
    });
  };

  // Change language
  const changeLanguage = async (languageCode: string): Promise<void> => {
    const isSupported = defaultConfig.supportedLanguages.some(lang => lang.code === languageCode);
    if (!isSupported) {
      throw new Error(`Language ${languageCode} is not supported`);
    }

    try {
      await loadTranslations(languageCode);
      setCurrentLanguage(languageCode);
      
      // Save preference
      if (defaultConfig.enableLocalStorage) {
        localStorage.setItem(defaultConfig.storageKey, languageCode);
      }
      
      // Update document direction for RTL languages
      const languageConfig = defaultConfig.supportedLanguages.find(lang => lang.code === languageCode);
      if (languageConfig?.rtl) {
        document.documentElement.dir = 'rtl';
      } else {
        document.documentElement.dir = 'ltr';
      }
    } catch (error) {
      console.error('Failed to change language:', error);
    }
  };

  // Get current language config
  const getCurrentLanguageConfig = (): LanguageConfig | null => {
    return defaultConfig.supportedLanguages.find(lang => lang.code === currentLanguage) || null;
  };

  // Format date
  const formatDate = (date: Date): string => {
    const languageConfig = getCurrentLanguageConfig();
    const format = languageConfig?.dateFormat || 'MM/DD/YYYY';
    
    const day = date.getDate().toString().padStart(2, '0');
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const year = date.getFullYear();
    
    return format
      .replace('DD', day)
      .replace('MM', month)
      .replace('YYYY', year.toString());
  };

  // Format number
  const formatNumber = (number: number): string => {
    const languageConfig = getCurrentLanguageConfig();
    const decimal = languageConfig?.numberFormat?.decimal || '.';
    const thousands = languageConfig?.numberFormat?.thousands || ',';
    
    return number.toLocaleString('en-US', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).replace(/[.,]/g, (match) => match === '.' ? decimal : thousands);
  };

  // Format currency
  const formatCurrency = (amount: number, currency?: string): string => {
    const languageConfig = getCurrentLanguageConfig();
    const currencyCode = currency || languageConfig?.currency || 'USD';
    
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currencyCode,
    }).format(amount);
  };

  // Check if RTL
  const isRTL = (): boolean => {
    const languageConfig = getCurrentLanguageConfig();
    return languageConfig?.rtl || false;
  };

  const contextValue: ILocalizationContext = {
    currentLanguage,
    supportedLanguages: defaultConfig.supportedLanguages,
    t,
    changeLanguage,
    formatDate,
    formatNumber,
    formatCurrency,
    isRTL,
  };

  return (
    <LocalizationContext.Provider value={contextValue}>
      {isInitialized ? children : (
        <div className="flex items-center justify-center min-h-screen">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
        </div>
      )}
    </LocalizationContext.Provider>
  );
};

// Hook to use localization context
export const useLocalization = (): ILocalizationContext => {
  const context = useContext(LocalizationContext);
  if (!context) {
    throw new Error('useLocalization must be used within a LocalizationProvider');
  }
  return context;
};

// Hook to get translation function
export const useTranslation = (namespace?: TranslationNamespace) => {
  const { t } = useLocalization();
  return (key: string, options?: Omit<TranslationOptions, 'ns'>) => t(key, { ...options, ns: namespace });
};
