import { Router } from 'express';
import { asyncHandler } from '@/middleware/errorHandler';
import { configService } from '@/services/configService';
import { ValidationError, NotFoundError } from '@/middleware/errorHandler';

const router = Router();

/**
 * GET /api/config/sample
 * Get a sample configuration
 */
router.get('/sample', asyncHandler(async (req, res) => {
  const sampleConfig = configService.generateSampleConfig();
  
  res.status(200).json({
    success: true,
    data: sampleConfig,
    message: 'Sample configuration generated successfully',
  });
}));

/**
 * POST /api/config/validate
 * Validate a configuration
 */
router.post('/validate', asyncHandler(async (req, res) => {
  const { config } = req.body;

  if (!config) {
    throw new ValidationError('Configuration data is required');
  }

  const validationResult = configService.validateConfig(config);

  res.status(200).json({
    success: validationResult.isValid,
    data: validationResult,
    message: validationResult.isValid 
      ? 'Configuration is valid' 
      : 'Configuration validation failed',
  });
}));

/**
 * POST /api/config/load
 * Load and validate configuration from object
 */
router.post('/load', asyncHandler(async (req, res) => {
  const { config } = req.body;

  if (!config) {
    throw new ValidationError('Configuration data is required');
  }

  const loadedConfig = await configService.loadConfigFromObject(config);

  res.status(200).json({
    success: true,
    data: loadedConfig,
    message: 'Configuration loaded successfully',
  });
}));

/**
 * POST /api/config/load-file
 * Load and validate configuration from file
 */
router.post('/load-file', asyncHandler(async (req, res) => {
  const { filePath } = req.body;

  if (!filePath) {
    throw new ValidationError('File path is required');
  }

  const loadedConfig = await configService.loadConfigFromFile(filePath);

  res.status(200).json({
    success: true,
    data: loadedConfig,
    message: 'Configuration loaded from file successfully',
  });
}));

/**
 * GET /api/config/schema
 * Get the configuration schema
 */
router.get('/schema', asyncHandler(async (req, res) => {
  // This would typically return the JSON schema for validation
  // For now, we'll return a basic structure
  const schema = {
    type: 'object',
    properties: {
      app: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          version: { type: 'string' },
          description: { type: 'string' },
        },
        required: ['name', 'version'],
      },
      components: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            type: { type: 'string', enum: ['page', 'component', 'layout', 'api'] },
            name: { type: 'string' },
            path: { type: 'string' },
            props: { type: 'object' },
            dependencies: { type: 'array', items: { type: 'string' } },
          },
          required: ['id', 'type', 'name'],
        },
      },
      routes: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            path: { type: 'string' },
            component: { type: 'string' },
            method: { type: 'string', enum: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'] },
            middleware: { type: 'array', items: { type: 'string' } },
          },
          required: ['path', 'component'],
        },
      },
      database: {
        type: 'object',
        properties: {
          type: { type: 'string', enum: ['postgresql', 'mysql', 'sqlite'] },
          connection: {
            type: 'object',
            properties: {
              host: { type: 'string' },
              port: { type: 'number' },
              database: { type: 'string' },
              username: { type: 'string' },
              password: { type: 'string' },
              url: { type: 'string' },
            },
            required: ['database'],
          },
        },
      },
    },
    required: ['app'],
  };

  res.status(200).json({
    success: true,
    data: schema,
    message: 'Configuration schema retrieved successfully',
  });
}));

export { router as configRoutes };
