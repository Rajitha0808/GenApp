import { z } from 'zod';

// Language configuration schema
export const LanguageConfigSchema = z.object({
  code: z.string(),
  name: z.string(),
  nativeName: z.string(),
  flag: z.string().optional(),
  rtl: z.boolean().default(false),
  dateFormat: z.string().default('MM/DD/YYYY'),
  timeFormat: z.string().default('12h'),
  currency: z.string().optional(),
  numberFormat: z.object({
    decimal: z.string().default('.'),
    thousands: z.string().default(','),
  }).optional(),
});

export type LanguageConfig = z.infer<typeof LanguageConfigSchema>;

// Translation key schema
export const TranslationKeySchema = z.string();

export type TranslationKey = z.infer<typeof TranslationKeySchema>;

// Translation namespace schema
export const TranslationNamespaceSchema = z.enum([
  'common',
  'auth',
  'dashboard',
  'forms',
  'tables',
  'csv',
  'errors',
  'navigation',
  'settings',
]);

export type TranslationNamespace = z.infer<typeof TranslationNamespaceSchema>;

// Translation schema
export const TranslationSchema = z.record(z.string());

export type Translation = z.infer<typeof TranslationSchema>;

// Localization configuration schema
export const LocalizationConfigSchema = z.object({
  defaultLanguage: z.string().default('en'),
  supportedLanguages: z.array(LanguageConfigSchema),
  fallbackLanguage: z.string().default('en'),
  enableAutoDetect: z.boolean().default(true),
  enableLocalStorage: z.boolean().default(true),
  enableCookieStorage: z.boolean().default(false),
  cookieName: z.string().default('locale'),
  storageKey: z.string().default('app-language'),
});

export type LocalizationConfig = z.infer<typeof LocalizationConfigSchema>;

// Translation file structure
export const TranslationFileSchema = z.object({
  language: z.string(),
  namespace: z.string(),
  translations: TranslationSchema,
  metadata: z.object({
    version: z.string(),
    lastUpdated: z.string(),
    contributors: z.array(z.string()).optional(),
  }).optional(),
});

export type TranslationFile = z.infer<typeof TranslationFileSchema>;

// Language detection result
export interface LanguageDetectionResult {
  detectedLanguage: string;
  confidence: number;
  fallbackUsed: boolean;
}

// Localization context interface
export interface LocalizationContext {
  currentLanguage: string;
  supportedLanguages: LanguageConfig[];
  t: (key: string, params?: Record<string, any>) => string;
  changeLanguage: (languageCode: string) => Promise<void>;
  formatDate: (date: Date) => string;
  formatNumber: (number: number) => string;
  formatCurrency: (amount: number, currency?: string) => string;
  isRTL: boolean;
}

// Translation interpolation options
export interface TranslationOptions {
  count?: number;
  context?: string;
  defaultValue?: string;
  ns?: TranslationNamespace;
}

// Pluralization rules
export interface PluralizationRules {
  [key: string]: (count: number) => string;
}

// Language metadata
export interface LanguageMetadata {
  code: string;
  name: string;
  nativeName: string;
  flag: string;
  rtl: boolean;
  region?: string;
  script?: string;
}

// Translation validation result
export interface TranslationValidationResult {
  isValid: boolean;
  missingKeys: string[];
  unusedKeys: string[];
  errors: string[];
}

// Export configuration
export interface ExportTranslationsOptions {
  languages: string[];
  namespaces: TranslationNamespace[];
  format: 'json' | 'csv' | 'xlsx';
  includeMetadata: boolean;
}
