import { 
  LocalizationConfig, 
  LanguageConfig, 
  TranslationNamespace, 
  TranslationFile,
  TranslationKey,
  TranslationOptions,
  LanguageDetectionResult,
  TranslationValidationResult,
  PluralizationRules,
  ExportTranslationsOptions
} from '../types/localization';
import { z } from 'zod';

export class LocalizationService {
  private static instance: LocalizationService;
  private config: LocalizationConfig;
  private translations: Map<string, Map<TranslationNamespace, Record<string, string>>> = new Map();
  private currentLanguage: string;
  private fallbackLanguage: string;

  private constructor(config: LocalizationConfig) {
    this.config = config;
    this.currentLanguage = config.defaultLanguage;
    this.fallbackLanguage = config.fallbackLanguage;
  }

  /**
   * Get singleton instance
   */
  static getInstance(config?: LocalizationConfig): LocalizationService {
    if (!LocalizationService.instance && config) {
      LocalizationService.instance = new LocalizationService(config);
    }
    return LocalizationService.instance;
  }

  /**
   * Initialize localization service
   */
  async initialize(): Promise<void> {
    // Load translations for all supported languages
    for (const language of this.config.supportedLanguages) {
      await this.loadLanguageTranslations(language.code);
    }
  }

  /**
   * Load translations for a specific language
   */
  private async loadLanguageTranslations(languageCode: string): Promise<void> {
    if (this.translations.has(languageCode)) {
      return; // Already loaded
    }

    const languageTranslations = new Map<TranslationNamespace, Record<string, string>>();

    // Load all namespaces for this language
    for (const namespace of Object.values(['common', 'auth', 'dashboard', 'forms', 'tables', 'csv', 'errors', 'navigation', 'settings'] as TranslationNamespace[])) {
      try {
        const translations = await this.loadTranslationFile(languageCode, namespace);
        languageTranslations.set(namespace, translations);
      } catch (error) {
        console.warn(`Failed to load translations for ${languageCode}:${namespace}`, error);
        // Set empty translations to prevent repeated loading attempts
        languageTranslations.set(namespace, {});
      }
    }

    this.translations.set(languageCode, languageTranslations);
  }

  /**
   * Load translation file from disk or API
   */
  private async loadTranslationFile(languageCode: string, namespace: TranslationNamespace): Promise<Record<string, string>> {
    // This would typically load from files or API
    // For now, return default translations
    return this.getDefaultTranslations(languageCode, namespace);
  }

  /**
   * Get default translations (fallback)
   */
  private getDefaultTranslations(languageCode: string, namespace: TranslationNamespace): Record<string, string> {
    const defaultTranslations: Record<string, Record<string, Record<string, string>>> = {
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

    return defaultTranslations[languageCode]?.[namespace] || {};
  }

  /**
   * Get translation
   */
  t(key: TranslationKey, options?: TranslationOptions): string {
    const language = options?.ns ? this.currentLanguage : this.currentLanguage;
    const namespace = options?.ns || 'common';

    // Try to get translation in current language
    const languageTranslations = this.translations.get(language);
    if (languageTranslations) {
      const namespaceTranslations = languageTranslations.get(namespace);
      if (namespaceTranslations && namespaceTranslations[key]) {
        return this.interpolate(namespaceTranslations[key], options?.params);
      }
    }

    // Try fallback language
    if (this.fallbackLanguage !== language) {
      const fallbackTranslations = this.translations.get(this.fallbackLanguage);
      if (fallbackTranslations) {
        const fallbackNamespaceTranslations = fallbackTranslations.get(namespace);
        if (fallbackNamespaceTranslations && fallbackNamespaceTranslations[key]) {
          return this.interpolate(fallbackNamespaceTranslations[key], options?.params);
        }
      }
    }

    // Return default value or key
    return options?.defaultValue || key;
  }

  /**
   * Interpolate parameters into translation string
   */
  private interpolate(text: string, params?: Record<string, any>): string {
    if (!params) return text;

    return text.replace(/\{\{(\w+)\}\}/g, (match, key) => {
      return params[key] !== undefined ? String(params[key]) : match;
    });
  }

  /**
   * Change current language
   */
  async changeLanguage(languageCode: string): Promise<void> {
    if (!this.isLanguageSupported(languageCode)) {
      throw new Error(`Language ${languageCode} is not supported`);
    }

    this.currentLanguage = languageCode;
    
    // Load translations if not already loaded
    if (!this.translations.has(languageCode)) {
      await this.loadLanguageTranslations(languageCode);
    }

    // Save preference
    if (this.config.enableLocalStorage) {
      localStorage.setItem(this.config.storageKey, languageCode);
    } else if (this.config.enableCookieStorage) {
      document.cookie = `${this.config.cookieName}=${languageCode}; path=/; max-age=31536000`;
    }
  }

  /**
   * Detect user's preferred language
   */
  detectLanguage(): LanguageDetectionResult {
    // Check stored preference first
    if (this.config.enableLocalStorage) {
      const storedLanguage = localStorage.getItem(this.config.storageKey);
      if (storedLanguage && this.isLanguageSupported(storedLanguage)) {
        return {
          detectedLanguage: storedLanguage,
          confidence: 1.0,
          fallbackUsed: false,
        };
      }
    }

    // Check cookie
    if (this.config.enableCookieStorage) {
      const cookies = document.cookie.split(';');
      const languageCookie = cookies.find(cookie => 
        cookie.trim().startsWith(`${this.config.cookieName}=`)
      );
      if (languageCookie) {
        const languageCode = languageCookie.split('=')[1];
        if (this.isLanguageSupported(languageCode)) {
          return {
            detectedLanguage: languageCode,
            confidence: 1.0,
            fallbackUsed: false,
          };
        }
      }
    }

    // Auto-detect from browser
    if (this.config.enableAutoDetect) {
      const browserLanguage = navigator.language || (navigator as any).userLanguage;
      if (browserLanguage) {
        const languageCode = browserLanguage.split('-')[0];
        if (this.isLanguageSupported(languageCode)) {
          return {
            detectedLanguage: languageCode,
            confidence: 0.8,
            fallbackUsed: false,
          };
        }
      }
    }

    // Use fallback
    return {
      detectedLanguage: this.fallbackLanguage,
      confidence: 0.5,
      fallbackUsed: true,
    };
  }

  /**
   * Check if language is supported
   */
  isLanguageSupported(languageCode: string): boolean {
    return this.config.supportedLanguages.some(lang => lang.code === languageCode);
  }

  /**
   * Get current language configuration
   */
  getCurrentLanguage(): LanguageConfig | null {
    return this.config.supportedLanguages.find(lang => lang.code === this.currentLanguage) || null;
  }

  /**
   * Get all supported languages
   */
  getSupportedLanguages(): LanguageConfig[] {
    return [...this.config.supportedLanguages];
  }

  /**
   * Format date according to current language
   */
  formatDate(date: Date): string {
    const languageConfig = this.getCurrentLanguage();
    const format = languageConfig?.dateFormat || 'MM/DD/YYYY';
    
    // Simple date formatting (in production, use a proper library like date-fns)
    const day = date.getDate().toString().padStart(2, '0');
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const year = date.getFullYear();
    
    return format
      .replace('DD', day)
      .replace('MM', month)
      .replace('YYYY', year.toString());
  }

  /**
   * Format number according to current language
   */
  formatNumber(number: number): string {
    const languageConfig = this.getCurrentLanguage();
    const decimal = languageConfig?.numberFormat?.decimal || '.';
    const thousands = languageConfig?.numberFormat?.thousands || ',';
    
    return number.toLocaleString('en-US', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).replace(/[.,]/g, (match) => match === '.' ? decimal : thousands);
  }

  /**
   * Format currency according to current language
   */
  formatCurrency(amount: number, currency?: string): string {
    const languageConfig = this.getCurrentLanguage();
    const currencyCode = currency || languageConfig?.currency || 'USD';
    
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currencyCode,
    }).format(amount);
  }

  /**
   * Check if current language is RTL
   */
  isRTL(): boolean {
    const languageConfig = this.getCurrentLanguage();
    return languageConfig?.rtl || false;
  }

  /**
   * Validate translations
   */
  validateTranslations(languageCode: string): TranslationValidationResult {
    const errors: string[] = [];
    const missingKeys: string[] = [];
    const unusedKeys: string[] = [];

    // This would check for missing/unused keys in a real implementation
    // For now, return a basic validation result

    return {
      isValid: errors.length === 0 && missingKeys.length === 0,
      missingKeys,
      unusedKeys,
      errors,
    };
  }

  /**
   * Export translations
   */
  async exportTranslations(options: ExportTranslationsOptions): Promise<string> {
    // Implementation for exporting translations in various formats
    const exportData: any = {};

    for (const languageCode of options.languages) {
      exportData[languageCode] = {};
      
      for (const namespace of options.namespaces) {
        const translations = this.translations.get(languageCode)?.get(namespace);
        if (translations) {
          exportData[languageCode][namespace] = translations;
        }
      }
    }

    return JSON.stringify(exportData, null, 2);
  }

  /**
   * Get configuration
   */
  getConfig(): LocalizationConfig {
    return { ...this.config };
  }

  /**
   * Update configuration
   */
  updateConfig(newConfig: Partial<LocalizationConfig>): void {
    this.config = { ...this.config, ...newConfig };
  }
}

// Export singleton instance getter
export const getLocalizationService = LocalizationService.getInstance;
