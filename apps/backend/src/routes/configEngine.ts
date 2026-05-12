import { Router } from 'express';
import { asyncHandler } from '@/middleware/errorHandler';
import { configEngineService } from '@/services/configEngineService';
import { ValidationError } from '@/middleware/errorHandler';

const router = Router();

/**
 * POST /api/config-engine/process
 * Process configuration using the Config Engine
 */
router.post('/process', asyncHandler(async (req, res) => {
  const { config } = req.body;

  if (!config) {
    throw new ValidationError('Configuration data is required');
  }

  const result = await configEngineService.processConfig(config);

  res.status(200).json({
    success: true,
    data: result,
    message: result.success 
      ? 'Configuration processed successfully' 
      : 'Configuration processed with warnings',
  });
}));

/**
 * POST /api/config-engine/validate
 * Validate configuration without processing
 */
router.post('/validate', asyncHandler(async (req, res) => {
  const { config } = req.body;

  if (!config) {
    throw new ValidationError('Configuration data is required');
  }

  const result = await configEngineService.validateConfig(config);

  res.status(200).json({
    success: result.success,
    data: result,
    message: result.success 
      ? 'Configuration is valid' 
      : 'Configuration validation failed with warnings',
  });
}));

/**
 * GET /api/config-engine/sample
 * Get a comprehensive sample configuration
 */
router.get('/sample', asyncHandler(async (req, res) => {
  const sampleConfig = configEngineService.getSampleConfig();
  
  res.status(200).json({
    success: true,
    data: sampleConfig,
    message: 'Sample configuration retrieved successfully',
  });
}));

/**
 * GET /api/config-engine/schema
 * Get configuration schema information
 */
router.get('/schema', asyncHandler(async (req, res) => {
  const schemaInfo = configEngineService.getSchemaInfo();
  
  res.status(200).json({
    success: true,
    data: schemaInfo,
    message: 'Schema information retrieved successfully',
  });
}));

/**
 * POST /api/config-engine/test
 * Test configuration with various edge cases
 */
router.post('/test', asyncHandler(async (req, res) => {
  const { testCases } = req.body;

  if (!testCases || !Array.isArray(testCases)) {
    throw new ValidationError('Test cases array is required');
  }

  const results = [];

  for (const testCase of testCases) {
    try {
      const result = await configEngineService.processConfig(testCase.config);
      results.push({
        name: testCase.name || 'Unnamed test',
        success: result.success,
        warningCount: result.warnings.length,
        warnings: result.warnings,
        metadata: result.metadata,
      });
    } catch (error) {
      results.push({
        name: testCase.name || 'Unnamed test',
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }

  res.status(200).json({
    success: true,
    data: {
      results,
      summary: {
        total: results.length,
        passed: results.filter(r => r.success).length,
        failed: results.filter(r => !r.success).length,
        totalWarnings: results.reduce((sum, r) => sum + (r.warningCount || 0), 0),
      },
    },
    message: 'Configuration tests completed',
  });
}));

/**
 * POST /api/config-engine/batch-process
 * Process multiple configurations in batch
 */
router.post('/batch-process', asyncHandler(async (req, res) => {
  const { configs } = req.body;

  if (!configs || !Array.isArray(configs)) {
    throw new ValidationError('Configs array is required');
  }

  if (configs.length > 100) {
    throw new ValidationError('Maximum 100 configs allowed per batch');
  }

  const results = [];
  const startTime = Date.now();

  for (const config of configs) {
    try {
      const result = await configEngineService.processConfig(config);
      results.push(result);
    } catch (error) {
      // Add error result without failing the entire batch
      results.push({
        success: false,
        config: configEngineService.processConfig({}).config,
        warnings: [{
          path: 'root',
          message: 'Batch processing error',
          severity: 'error' as const,
          code: 'BATCH_ERROR',
        }],
        metadata: {
          processedAt: new Date().toISOString(),
          fieldsProcessed: 0,
          fieldsProvided: 0,
          defaultsApplied: [],
          unknownFieldsRemoved: [],
        },
      });
    }
  }

  const processingTime = Date.now() - startTime;

  res.status(200).json({
    success: true,
    data: {
      results,
      summary: {
        total: results.length,
        successful: results.filter(r => r.success).length,
        failed: results.filter(r => !r.success).length,
        processingTimeMs: processingTime,
        averageTimePerConfig: processingTime / results.length,
      },
    },
    message: `Batch processing completed for ${configs.length} configurations`,
  });
}));

/**
 * GET /api/config-engine/health
 * Health check for the Config Engine service
 */
router.get('/health', asyncHandler(async (req, res) => {
  // Test the engine with a simple config
  const testConfig = { appName: 'Health Check Test' };
  const result = await configEngineService.processConfig(testConfig);

  const healthStatus = {
    status: result.success ? 'healthy' : 'degraded',
    timestamp: new Date().toISOString(),
    engine: {
      available: true,
      processing: result.success,
      warningCount: result.warnings.length,
    },
    memory: {
      used: process.memoryUsage(),
    },
  };

  res.status(result.success ? 200 : 503).json({
    success: result.success,
    data: healthStatus,
    message: result.success 
      ? 'Config Engine is healthy' 
      : 'Config Engine is degraded',
  });
}));

export { router as configEngineRoutes };
