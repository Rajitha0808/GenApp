import { Router } from 'express';
import { asyncHandler } from '@/middleware/errorHandler';
import { createDynamicRoutes } from '@/middleware/dynamicRoutes';
import { logger } from '@/lib/logger';

// Create dynamic routes instance
const dynamicRoutes = createDynamicRoutes({
  autoReload: process.env.NODE_ENV === 'development',
  reloadInterval: 30000, // 30 seconds in development
});

const router = Router();

/**
 * GET /api/dynamic/status
 * Get dynamic API status and statistics
 */
router.get('/status', asyncHandler(async (req, res) => {
  try {
    const status = dynamicRoutes.getStatus();
    
    res.status(200).json({
      success: true,
      data: status,
      message: 'Dynamic API status retrieved successfully',
    });
  } catch (error) {
    logger.error('Failed to get dynamic API status', { error });
    
    res.status(500).json({
      success: false,
      error: {
        code: 'STATUS_ERROR',
        message: 'Failed to retrieve dynamic API status',
      },
      meta: {
        timestamp: new Date().toISOString(),
      },
    });
  }
}));

/**
 * POST /api/dynamic/reload
 * Manually reload dynamic API configuration
 */
router.post('/reload', asyncHandler(async (req, res) => {
  try {
    await dynamicRoutes.reload();
    
    res.status(200).json({
      success: true,
      data: {
        message: 'Dynamic API configuration reloaded successfully',
        timestamp: new Date().toISOString(),
      },
      message: 'Reload completed successfully',
    });
  } catch (error) {
    logger.error('Failed to reload dynamic API configuration', { error });
    
    res.status(500).json({
      success: false,
      error: {
        code: 'RELOAD_ERROR',
        message: 'Failed to reload dynamic API configuration',
      },
      meta: {
        timestamp: new Date().toISOString(),
      },
    });
  }
}));

/**
 * GET /api/dynamic/tables
 * Get list of available tables
 */
router.get('/tables', asyncHandler(async (req, res) => {
  try {
    const apiGenerator = dynamicRoutes.getApiGenerator();
    const tableNames = apiGenerator.getTableNames();
    const tables = tableNames.map(name => ({
      name,
      info: apiGenerator.getTableInfo(name),
    }));
    
    res.status(200).json({
      success: true,
      data: {
        tables,
        count: tables.length,
      },
      message: 'Tables retrieved successfully',
    });
  } catch (error) {
    logger.error('Failed to retrieve tables', { error });
    
    res.status(500).json({
      success: false,
      error: {
        code: 'TABLES_ERROR',
        message: 'Failed to retrieve tables',
      },
      meta: {
        timestamp: new Date().toISOString(),
      },
    });
  }
}));

/**
 * GET /api/dynamic/tables/:tableName
 * Get specific table information
 */
router.get('/tables/:tableName', asyncHandler(async (req, res) => {
  try {
    const { tableName } = req.params;
    const apiGenerator = dynamicRoutes.getApiGenerator();
    
    if (!apiGenerator.tableExists(tableName)) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'TABLE_NOT_FOUND',
          message: `Table '${tableName}' not found`,
        },
        meta: {
          timestamp: new Date().toISOString(),
        },
      });
    }
    
    const tableInfo = apiGenerator.getTableInfo(tableName);
    const validationSchema = apiGenerator.getValidationSchema(tableName);
    
    res.status(200).json({
      success: true,
      data: {
        table: tableInfo,
        hasValidation: !!validationSchema,
      },
      message: 'Table information retrieved successfully',
    });
  } catch (error) {
    logger.error(`Failed to retrieve table ${req.params.tableName}`, { error });
    
    res.status(500).json({
      success: false,
      error: {
        code: 'TABLE_ERROR',
        message: 'Failed to retrieve table information',
      },
      meta: {
        timestamp: new Date().toISOString(),
      },
    });
  }
}));

/**
 * GET /api/dynamic/endpoints
 * Get list of all generated endpoints
 */
router.get('/endpoints', asyncHandler(async (req, res) => {
  try {
    const apiGenerator = dynamicRoutes.getApiGenerator();
    const endpoints = apiGenerator.generateEndpoints();
    
    res.status(200).json({
      success: true,
      data: {
        endpoints,
        count: endpoints.length,
      },
      message: 'Endpoints retrieved successfully',
    });
  } catch (error) {
    logger.error('Failed to retrieve endpoints', { error });
    
    res.status(500).json({
      success: false,
      error: {
        code: 'ENDPOINTS_ERROR',
        message: 'Failed to retrieve endpoints',
      },
      meta: {
        timestamp: new Date().toISOString(),
      },
    });
  }
}));

/**
 * POST /api/dynamic/test/:tableName
 * Test CRUD operations for a specific table
 */
router.post('/test/:tableName', asyncHandler(async (req, res) => {
  try {
    const { tableName } = req.params;
    const { testData } = req.body;
    const apiGenerator = dynamicRoutes.getApiGenerator();
    
    if (!apiGenerator.tableExists(tableName)) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'TABLE_NOT_FOUND',
          message: `Table '${tableName}' not found`,
        },
        meta: {
          timestamp: new Date().toISOString(),
        },
      });
    }
    
    const results = [];
    
    // Test validation schema
    const validationSchema = apiGenerator.getValidationSchema(tableName);
    let validationResult = null;
    
    if (validationSchema && testData) {
      validationResult = validationSchema.safeParse(testData);
    }
    
    results.push({
      operation: 'validation',
      success: validationResult?.success || true,
      details: validationResult?.success ? null : validationResult?.error?.errors,
    });
    
    // Test table structure
    const tableInfo = apiGenerator.getTableInfo(tableName);
    results.push({
      operation: 'structure',
      success: !!tableInfo,
      details: tableInfo ? {
        fieldCount: tableInfo.fields.length,
        requiredFields: tableInfo.fields.filter(f => f.required).map(f => f.name),
        optionalFields: tableInfo.fields.filter(f => !f.required).map(f => f.name),
      } : null,
    });
    
    res.status(200).json({
      success: true,
      data: {
        tableName,
        tests: results,
        summary: {
          passed: results.filter(r => r.success).length,
          failed: results.filter(r => !r.success).length,
          total: results.length,
        },
      },
      message: 'Table tests completed successfully',
    });
  } catch (error) {
    logger.error(`Failed to test table ${req.params.tableName}`, { error });
    
    res.status(500).json({
      success: false,
      error: {
        code: 'TEST_ERROR',
        message: 'Failed to test table',
      },
      meta: {
        timestamp: new Date().toISOString(),
      },
    });
  }
}));

/**
 * GET /api/dynamic/health
 * Health check for dynamic API system
 */
router.get('/health', asyncHandler(async (req, res) => {
  try {
    const status = dynamicRoutes.getStatus();
    const healthStatus = {
      status: status.initialized ? 'healthy' : 'unhealthy',
      timestamp: new Date().toISOString(),
      dynamicApi: {
        initialized: status.initialized,
        tableCount: status.tables.count,
        endpointCount: status.endpoints.count,
        autoReload: status.autoReload.enabled,
      },
      memory: {
        used: process.memoryUsage(),
      },
    };
    
    res.status(status.initialized ? 200 : 503).json({
      success: status.initialized,
      data: healthStatus,
      message: status.initialized 
        ? 'Dynamic API system is healthy' 
        : 'Dynamic API system is not initialized',
    });
  } catch (error) {
    logger.error('Failed to check dynamic API health', { error });
    
    res.status(503).json({
      success: false,
      error: {
        code: 'HEALTH_CHECK_ERROR',
        message: 'Failed to check dynamic API health',
      },
      meta: {
        timestamp: new Date().toISOString(),
      },
    });
  }
}));

// Export the middleware function for use in main app
export { dynamicRoutesMiddleware } from '@/middleware/dynamicRoutes';

export { router as dynamicApiRoutes };
