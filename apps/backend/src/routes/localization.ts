import { Router } from 'express';
import { asyncHandler } from '@/middleware/errorHandler';
import { getBackendLocalizationService } from '@/services/localizationService';
import { authenticate, AuthenticatedRequest } from '@/middleware/auth';
import { logger } from '@/lib/logger';

const router = Router();

/**
 * GET /api/localization/languages
 * Get all supported languages
 */
router.get('/languages', asyncHandler(async (req, res) => {
  try {
    const localizationService = getBackendLocalizationService();
    const languages = localizationService.getSupportedLanguages();
    
    logger.info('Languages retrieved', { count: languages.length });

    res.status(200).json({
      success: true,
      data: { languages },
      message: 'Languages retrieved successfully',
    });
  } catch (error) {
    logger.error('Failed to retrieve languages', { error });
    
    res.status(500).json({
      success: false,
      error: {
        code: 'GET_LANGUAGES_ERROR',
        message: 'Failed to retrieve supported languages',
      },
      meta: {
        timestamp: new Date().toISOString(),
      },
    });
  }
}));

/**
 * GET /api/localization/current
 * Get current language
 */
router.get('/current', authenticate, asyncHandler(async (req: AuthenticatedRequest, res) => {
  try {
    const acceptLanguage = req.headers['accept-language'];
    const localizationService = getBackendLocalizationService();
    
    // Detect language from headers or use fallback
    const detection = localizationService.detectLanguage(acceptLanguage);
    const currentLanguage = localizationService.getCurrentLanguage();
    
    logger.info('Current language retrieved', { 
      detected: detection.detectedLanguage,
      current: currentLanguage?.code,
    });

    res.status(200).json({
      success: true,
      data: {
        currentLanguage: currentLanguage,
        detectedLanguage: detection.detectedLanguage,
        fallbackUsed: detection.fallbackUsed,
      },
      message: 'Current language retrieved successfully',
    });
  } catch (error) {
    logger.error('Failed to retrieve current language', { error });
    
    res.status(500).json({
      success: false,
      error: {
        code: 'GET_CURRENT_LANGUAGE_ERROR',
        message: 'Failed to retrieve current language',
      },
      meta: {
        timestamp: new Date().toISOString(),
      },
    });
  }
}));

/**
 * POST /api/localization/change
 * Change current language
 */
router.post('/change', authenticate, asyncHandler(async (req: AuthenticatedRequest, res) => {
  const userId = req.user!.id;
  const { languageCode } = req.body;

  if (!languageCode) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'MISSING_LANGUAGE_CODE',
        message: 'Language code is required',
      },
      meta: {
        timestamp: new Date().toISOString(),
      },
    });
  }

  try {
    const localizationService = getBackendLocalizationService();
    await localizationService.changeLanguage(languageCode);
    
    logger.info('Language changed', { userId, languageCode });

    res.status(200).json({
      success: true,
      data: {
        languageCode,
        currentLanguage: localizationService.getCurrentLanguage(),
      },
      message: 'Language changed successfully',
    });
  } catch (error) {
    logger.error('Failed to change language', { error, userId, languageCode });
    
    res.status(400).json({
      success: false,
      error: {
        code: 'CHANGE_LANGUAGE_ERROR',
        message: error instanceof Error ? error.message : 'Failed to change language',
      },
      meta: {
        timestamp: new Date().toISOString(),
      },
    });
  }
}));

/**
 * GET /api/localization/translations/:languageCode
 * Get translations for a specific language
 */
router.get('/translations/:languageCode', asyncHandler(async (req, res) => {
  const { languageCode } = req.params;
  const { namespace } = req.query;

  if (!languageCode) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'MISSING_LANGUAGE_CODE',
        message: 'Language code is required',
      },
      meta: {
        timestamp: new Date().toISOString(),
      },
    });
  }

  try {
    const localizationService = getBackendLocalizationService();
    
    // Load translations for the requested language
    await localizationService.changeLanguage(languageCode);
    
    // Get translations for specific namespace if requested
    const translations: any = {};
    
    if (namespace) {
      // Return specific namespace
      translations[namespace] = localizationService.t('', { ns: namespace as any });
    } else {
      // Return all namespaces
      const namespaces = ['common', 'auth', 'dashboard', 'forms', 'tables', 'csv', 'errors', 'navigation', 'settings'];
      for (const ns of namespaces) {
        translations[ns] = localizationService.t('', { ns: ns as any });
      }
    }

    logger.info('Translations retrieved', { languageCode, namespace });

    res.status(200).json({
      success: true,
      data: {
        languageCode,
        translations,
      },
      message: 'Translations retrieved successfully',
    });
  } catch (error) {
    logger.error('Failed to retrieve translations', { error, languageCode });
    
    res.status(500).json({
      success: false,
      error: {
        code: 'GET_TRANSLATIONS_ERROR',
        message: 'Failed to retrieve translations',
      },
      meta: {
        timestamp: new Date().toISOString(),
      },
    });
  }
}));

/**
 * POST /api/localization/validate
 * Validate translations
 */
router.post('/validate', authenticate, asyncHandler(async (req: AuthenticatedRequest, res) => {
  const userId = req.user!.id;
  const { languageCode } = req.body;

  if (!languageCode) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'MISSING_LANGUAGE_CODE',
        message: 'Language code is required',
      },
      meta: {
        timestamp: new Date().toISOString(),
      },
    });
  }

  try {
    const localizationService = getBackendLocalizationService();
    const validation = localizationService.validateTranslations(languageCode);
    
    logger.info('Translations validated', { userId, languageCode, isValid: validation.isValid });

    res.status(200).json({
      success: true,
      data: validation,
      message: 'Translations validated successfully',
    });
  } catch (error) {
    logger.error('Failed to validate translations', { error, userId, languageCode });
    
    res.status(500).json({
      success: false,
      error: {
        code: 'VALIDATE_TRANSLATIONS_ERROR',
        message: 'Failed to validate translations',
      },
      meta: {
        timestamp: new Date().toISOString(),
      },
    });
  }
}));

/**
 * GET /api/localization/export
 * Export translations
 */
router.get('/export', authenticate, asyncHandler(async (req: AuthenticatedRequest, res) => {
  const userId = req.user!.id;
  const { 
    languages = 'en,es',
    namespaces = 'common,auth,dashboard,forms,tables,csv,errors,navigation,settings',
    format = 'json'
  } = req.query;

  try {
    const localizationService = getBackendLocalizationService();
    const exportData = await localizationService.exportTranslations({
      languages: languages.split(','),
      namespaces: namespaces.split(',') as any[],
      format: format as any,
      includeMetadata: true,
    });

    logger.info('Translations exported', { userId, languages, namespaces, format });

    // Set appropriate content type
    const contentType = format === 'csv' 
      ? 'text/csv' 
      : 'application/json';
    
    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Disposition', `attachment; filename="translations.${format}"`);
    
    res.status(200).send(exportData);
  } catch (error) {
    logger.error('Failed to export translations', { error, userId });
    
    res.status(500).json({
      success: false,
      error: {
        code: 'EXPORT_TRANSLATIONS_ERROR',
        message: 'Failed to export translations',
      },
      meta: {
        timestamp: new Date().toISOString(),
      },
    });
  }
}));

/**
 * GET /api/localization/config
 * Get localization configuration
 */
router.get('/config', asyncHandler(async (req, res) => {
  try {
    const localizationService = getBackendLocalizationService();
    const config = localizationService.getConfig();
    
    logger.info('Localization config retrieved');

    res.status(200).json({
      success: true,
      data: { config },
      message: 'Localization configuration retrieved successfully',
    });
  } catch (error) {
    logger.error('Failed to retrieve localization config', { error });
    
    res.status(500).json({
      success: false,
      error: {
        code: 'GET_CONFIG_ERROR',
        message: 'Failed to retrieve localization configuration',
      },
      meta: {
        timestamp: new Date().toISOString(),
      },
    });
  }
}));

/**
 * PUT /api/localization/config
 * Update localization configuration
 */
router.put('/config', authenticate, asyncHandler(async (req: AuthenticatedRequest, res) => {
  const userId = req.user!.id;
  const configUpdates = req.body;

  try {
    const localizationService = getBackendLocalizationService();
    localizationService.updateConfig(configUpdates);
    
    logger.info('Localization config updated', { userId, configUpdates });

    res.status(200).json({
      success: true,
      data: {
        config: localizationService.getConfig(),
      },
      message: 'Localization configuration updated successfully',
    });
  } catch (error) {
    logger.error('Failed to update localization config', { error, userId });
    
    res.status(500).json({
      success: false,
      error: {
        code: 'UPDATE_CONFIG_ERROR',
        message: 'Failed to update localization configuration',
      },
      meta: {
        timestamp: new Date().toISOString(),
      },
    });
  }
}));

/**
 * GET /api/localization/health
 * Health check for localization service
 */
router.get('/health', asyncHandler(async (req, res) => {
  try {
    const localizationService = getBackendLocalizationService();
    const currentLanguage = localizationService.getCurrentLanguage();
    const supportedLanguages = localizationService.getSupportedLanguages();
    
    const healthStatus = {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      localization: {
        available: true,
        currentLanguage: currentLanguage?.code,
        supportedLanguages: supportedLanguages.length,
        isRTL: localizationService.isRTL(),
      },
      memory: {
        used: process.memoryUsage(),
      },
    };

    res.status(200).json({
      success: true,
      data: healthStatus,
      message: 'Localization service is healthy',
    });
  } catch (error) {
    logger.error('Localization health check failed', { error });
    
    res.status(500).json({
      success: false,
      error: {
        code: 'HEALTH_CHECK_ERROR',
        message: 'Localization health check failed',
      },
      meta: {
        timestamp: new Date().toISOString(),
      },
    });
  }
}));

export { router as localizationRoutes };
