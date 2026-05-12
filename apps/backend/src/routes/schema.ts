import { Router } from 'express';
import { asyncHandler } from '@/middleware/errorHandler';
import { prismaSchemaGenerator } from '@/services/prismaSchemaGenerator';
import { configEngineService } from '@/services/configEngineService';
import { logger } from '@/lib/logger';

const router = Router();

/**
 * POST /api/schema/generate
 * Generate Prisma schema from configuration
 */
router.post('/generate', asyncHandler(async (req, res) => {
  const { config, options = {} } = req.body;

  if (!config) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'MISSING_CONFIG',
        message: 'Configuration is required',
      },
      meta: {
        timestamp: new Date().toISOString(),
      },
    });
  }

  try {
    logger.info('Generating Prisma schema from configuration');
    
    const result = await prismaSchemaGenerator.generateSchema(config, options);
    
    const statusCode = result.success ? 200 : 500;
    
    res.status(statusCode).json({
      success: result.success,
      data: {
        schemaPath: result.schemaPath,
        tablesGenerated: result.tablesGenerated,
        migrationRun: result.migrationRun,
        backupPath: result.backupPath,
      },
      warnings: result.warnings,
      errors: result.errors,
      message: result.success 
        ? 'Prisma schema generated successfully' 
        : 'Schema generation failed',
    });
  } catch (error) {
    logger.error('Schema generation error', { error });
    
    res.status(500).json({
      success: false,
      error: {
        code: 'GENERATION_ERROR',
        message: 'Failed to generate Prisma schema',
      },
      meta: {
        timestamp: new Date().toISOString(),
      },
    });
  }
}));

/**
 * POST /api/schema/generate-from-sample
 * Generate schema from sample configuration
 */
router.post('/generate-from-sample', asyncHandler(async (req, res) => {
  const { options = {} } = req.body;

  try {
    logger.info('Generating Prisma schema from sample configuration');
    
    const sampleConfig = configEngineService.getSampleConfig();
    const result = await prismaSchemaGenerator.generateSchema(sampleConfig, options);
    
    const statusCode = result.success ? 200 : 500;
    
    res.status(statusCode).json({
      success: result.success,
      data: {
        schemaPath: result.schemaPath,
        tablesGenerated: result.tablesGenerated,
        migrationRun: result.migrationRun,
        backupPath: result.backupPath,
        sampleConfig: sampleConfig.database?.tables?.map(table => ({
          name: table.name,
          fieldCount: table.fields.length,
        })),
      },
      warnings: result.warnings,
      errors: result.errors,
      message: result.success 
        ? 'Prisma schema generated from sample configuration' 
        : 'Schema generation from sample failed',
    });
  } catch (error) {
    logger.error('Sample schema generation error', { error });
    
    res.status(500).json({
      success: false,
      error: {
        code: 'SAMPLE_GENERATION_ERROR',
        message: 'Failed to generate Prisma schema from sample',
      },
      meta: {
        timestamp: new Date().toISOString(),
      },
    });
  }
}));

/**
 * POST /api/schema/validate
 * Validate existing Prisma schema
 */
router.post('/validate', asyncHandler(async (req, res) => {
  const { schemaPath } = req.body;

  if (!schemaPath) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'MISSING_PATH',
        message: 'Schema path is required',
      },
      meta: {
        timestamp: new Date().toISOString(),
      },
    });
  }

  try {
    logger.info('Validating Prisma schema', { schemaPath });
    
    const result = await prismaSchemaGenerator.validateSchema(schemaPath);
    
    res.status(result.valid ? 200 : 400).json({
      success: result.valid,
      data: {
        valid: result.valid,
        schemaPath,
      },
      warnings: result.warnings,
      errors: result.errors,
      message: result.valid 
        ? 'Prisma schema is valid' 
        : 'Prisma schema validation failed',
    });
  } catch (error) {
    logger.error('Schema validation error', { error, schemaPath });
    
    res.status(500).json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Failed to validate Prisma schema',
      },
      meta: {
        timestamp: new Date().toISOString(),
      },
    });
  }
}));

/**
 * GET /api/schema/types
 * Get supported field types and mappings
 */
router.get('/types', asyncHandler(async (req, res) => {
  try {
    const supportedTypes = prismaSchemaGenerator.getSupportedTypes();
    const typeMappings = prismaSchemaGenerator.getTypeMappings();
    
    res.status(200).json({
      success: true,
      data: {
        supportedTypes,
        typeMappings,
        count: supportedTypes.length,
      },
      message: 'Supported types retrieved successfully',
    });
  } catch (error) {
    logger.error('Failed to get supported types', { error });
    
    res.status(500).json({
      success: false,
      error: {
        code: 'TYPES_ERROR',
        message: 'Failed to retrieve supported types',
      },
      meta: {
        timestamp: new Date().toISOString(),
      },
    });
  }
}));

/**
 * POST /api/schema/preview
 * Preview schema generation without writing files
 */
router.post('/preview', asyncHandler(async (req, res) => {
  const { config } = req.body;

  if (!config) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'MISSING_CONFIG',
        message: 'Configuration is required',
      },
      meta: {
        timestamp: new Date().toISOString(),
      },
    });
  }

  try {
    logger.info('Previewing Prisma schema generation');
    
    if (!config.database?.tables || config.database.tables.length === 0) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'NO_TABLES',
          message: 'No tables found in configuration',
        },
        meta: {
          timestamp: new Date().toISOString(),
        },
      });
    }

    // Generate schema content without writing to file
    const schemaGenerator = new (require('@/services/prismaSchemaGenerator')).PrismaSchemaGenerator();
    
    // Create a temporary generator to access the generateSchemaContent method
    const tempGenerator = new (require('@/services/prismaSchemaGenerator')).PrismaSchemaGenerator();
    const warnings: string[] = [];
    
    // We'll need to make generateSchemaContent public or create a preview method
    // For now, we'll provide a basic preview
    const preview = {
      tables: config.database.tables.map(table => ({
        name: table.name,
        fields: table.fields.map(field => ({
          name: field.name,
          type: field.type,
          required: field.required,
          nullable: field.nullable,
          unique: field.unique,
          indexed: field.indexed,
          default: field.default,
        })),
        primaryKey: table.primaryKey,
        indexes: table.indexes || [],
        relationships: table.relationships || [],
      })),
      databaseType: config.database?.type || 'postgresql',
      tableCount: config.database.tables.length,
      totalFields: config.database.tables.reduce((sum, table) => sum + table.fields.length, 0),
    };

    res.status(200).json({
      success: true,
      data: preview,
      message: 'Schema preview generated successfully',
    });
  } catch (error) {
    logger.error('Schema preview error', { error });
    
    res.status(500).json({
      success: false,
      error: {
        code: 'PREVIEW_ERROR',
        message: 'Failed to generate schema preview',
      },
      meta: {
        timestamp: new Date().toISOString(),
      },
    });
  }
}));

/**
 * POST /api/schema/migrate
 * Run database migrations
 */
router.post('/migrate', asyncHandler(async (req, res) => {
  const { schemaPath } = req.body;

  if (!schemaPath) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'MISSING_PATH',
        message: 'Schema path is required',
      },
      meta: {
        timestamp: new Date().toISOString(),
      },
    });
  }

  try {
    logger.info('Running database migrations', { schemaPath });
    
    const warnings: string[] = [];
    const errors: string[] = [];
    
    const migrationResult = await prismaSchemaGenerator.runMigrations(schemaPath, warnings, errors);
    
    res.status(migrationResult ? 200 : 500).json({
      success: migrationResult,
      data: {
        migrationRun: migrationResult,
        schemaPath,
      },
      warnings,
      errors,
      message: migrationResult 
        ? 'Database migrations completed successfully' 
        : 'Database migrations failed',
    });
  } catch (error) {
    logger.error('Migration error', { error, schemaPath });
    
    res.status(500).json({
      success: false,
      error: {
        code: 'MIGRATION_ERROR',
        message: 'Failed to run database migrations',
      },
      meta: {
        timestamp: new Date().toISOString(),
      },
    });
  }
}));

/**
 * GET /api/schema/health
 * Health check for schema generator
 */
router.get('/health', asyncHandler(async (req, res) => {
  try {
    const supportedTypes = prismaSchemaGenerator.getSupportedTypes();
    
    const healthStatus = {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      schemaGenerator: {
        available: true,
        supportedTypesCount: supportedTypes.length,
        supportedTypes,
      },
      memory: {
        used: process.memoryUsage(),
      },
    };

    res.status(200).json({
      success: true,
      data: healthStatus,
      message: 'Schema generator is healthy',
    });
  } catch (error) {
    logger.error('Schema generator health check failed', { error });
    
    res.status(503).json({
      success: false,
      error: {
        code: 'HEALTH_CHECK_ERROR',
        message: 'Schema generator health check failed',
      },
      meta: {
        timestamp: new Date().toISOString(),
      },
    });
  }
}));

export { router as schemaRoutes };
