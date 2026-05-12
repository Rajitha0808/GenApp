import { Router } from 'express';
import { asyncHandler } from '@/middleware/errorHandler';
import { uploadCsv, parseCsv, CsvUploadRequest, cleanupCsvFile } from '@/middleware/csvUpload';
import { csvImportService } from '@/services/csvImportService';
import { authenticate, AuthenticatedRequest } from '@/middleware/auth';
import { logger } from '@/lib/logger';

const router = Router();

/**
 * POST /api/csv/upload
 * Upload and parse CSV file
 */
router.post('/upload', authenticate, uploadCsv, parseCsv, asyncHandler(async (req: CsvUploadRequest, res) => {
  const userId = req.user!.id;
  const csvData = req.csvData!;

  try {
    // Validate CSV structure
    const validation = csvImportService.validateCsvStructure(csvData);
    
    if (!validation.valid) {
      // Clean up uploaded file
      if (req.file) {
        cleanupCsvFile(req.file.path);
      }
      
      return res.status(400).json({
        success: false,
        error: {
          code: 'INVALID_CSV_STRUCTURE',
          message: 'CSV structure is invalid',
          details: validation.errors,
        },
        meta: {
          timestamp: new Date().toISOString(),
        },
      });
    }

    logger.info('CSV file uploaded and parsed successfully', {
      userId,
      filename: req.file!.filename,
      headers: csvData.headers.length,
      rows: csvData.totalRows,
    });

    res.status(200).json({
      success: true,
      data: {
        filename: req.file!.filename,
        fileSize: req.file!.size,
        headers: csvData.headers,
        totalRows: csvData.totalRows,
        preview: csvData.rows.slice(0, 5), // First 5 rows for preview
      },
      message: 'CSV file uploaded and parsed successfully',
    });
  } catch (error) {
    // Clean up uploaded file on error
    if (req.file) {
      cleanupCsvFile(req.file.path);
    }
    
    logger.error('CSV upload error', { error, userId });
    
    res.status(500).json({
      success: false,
      error: {
        code: 'UPLOAD_ERROR',
        message: 'Failed to upload CSV file',
      },
      meta: {
        timestamp: new Date().toISOString(),
      },
    });
  }
}));

/**
 * POST /api/csv/mapping
 * Get suggested field mappings for CSV
 */
router.post('/mapping', authenticate, asyncHandler(async (req: AuthenticatedRequest, res) => {
  const userId = req.user!.id;
  const { headers, tableName } = req.body;

  if (!headers || !Array.isArray(headers) || !tableName) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'INVALID_REQUEST',
        message: 'Headers array and tableName are required',
      },
      meta: {
        timestamp: new Date().toISOString(),
      },
    });
  }

  try {
    const mappings = await csvImportService.suggestFieldMappings(headers, tableName);
    
    logger.info('Field mappings generated', {
      userId,
      tableName,
      csvHeaders: headers.length,
      suggestedMappings: mappings.length,
    });

    res.status(200).json({
      success: true,
      data: {
        tableName,
        csvHeaders: headers,
        fieldMappings: mappings,
      },
      message: 'Field mappings generated successfully',
    });
  } catch (error) {
    logger.error('Field mapping error', { error, userId, tableName });
    
    res.status(500).json({
      success: false,
      error: {
        code: 'MAPPING_ERROR',
        message: 'Failed to generate field mappings',
      },
      meta: {
        timestamp: new Date().toISOString(),
      },
    });
  }
}));

/**
 * POST /api/csv/import
 * Import CSV data into database
 */
router.post('/import', authenticate, asyncHandler(async (req: AuthenticatedRequest, res) => {
  const userId = req.user!.id;
  const {
    tableName,
    csvData,
    fieldMappings,
    options = {},
  } = req.body;

  if (!tableName || !csvData || !fieldMappings) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'INVALID_REQUEST',
        message: 'TableName, csvData, and fieldMappings are required',
      },
      meta: {
        timestamp: new Date().toISOString(),
      },
    });
  }

  try {
    // Set default options
    const importOptions = {
      skipHeader: true,
      batchSize: 100,
      dryRun: false,
      ...options,
    };

    // Import CSV data
    const result = await csvImportService.importCsv(csvData, {
      tableName,
      fieldMappings,
      ...importOptions,
      onProgress: (progress) => {
        // You could emit progress via WebSocket or store in database
        logger.info('Import progress', { userId, tableName, progress });
      },
    });

    logger.info('CSV import completed', {
      userId,
      tableName,
      success: result.success,
      importedRows: result.importedRows,
      failedRows: result.failedRows,
      duplicates: result.duplicates,
    });

    const statusCode = result.success ? 200 : 400;

    res.status(statusCode).json({
      success: result.success,
      data: {
        tableName,
        totalRows: result.totalRows,
        importedRows: result.importedRows,
        failedRows: result.failedRows,
        duplicates: result.duplicates,
        errors: result.errors,
        warnings: result.warnings,
      },
      error: result.success ? null : {
        code: 'IMPORT_FAILED',
        message: 'CSV import completed with errors',
        details: result.errors,
      },
      message: result.success 
        ? 'CSV import completed successfully' 
        : 'CSV import completed with some errors',
    });
  } catch (error) {
    logger.error('CSV import error', { error, userId, tableName });
    
    res.status(500).json({
      success: false,
      error: {
        code: 'IMPORT_ERROR',
        message: 'Failed to import CSV data',
      },
      meta: {
        timestamp: new Date().toISOString(),
      },
    });
  }
}));

/**
 * POST /api/csv/preview
 * Preview CSV import without inserting data
 */
router.post('/preview', authenticate, asyncHandler(async (req: AuthenticatedRequest, res) => {
  const userId = req.user!.id;
  const {
    tableName,
    csvData,
    fieldMappings,
  } = req.body;

  if (!tableName || !csvData || !fieldMappings) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'INVALID_REQUEST',
        message: 'TableName, csvData, and fieldMappings are required',
      },
      meta: {
        timestamp: new Date().toISOString(),
      },
    });
  }

  try {
    // Run import in dry-run mode
    const result = await csvImportService.importCsv(csvData, {
      tableName,
      fieldMappings,
      skipHeader: true,
      batchSize: 100,
      dryRun: true,
    });

    logger.info('CSV preview completed', {
      userId,
      tableName,
      totalRows: result.totalRows,
      potentialImports: result.importedRows,
      potentialErrors: result.failedRows,
    });

    res.status(200).json({
      success: true,
      data: {
        tableName,
        totalRows: result.totalRows,
        potentialImports: result.importedRows,
        potentialErrors: result.failedRows,
        potentialDuplicates: result.duplicates,
        errors: result.errors,
        warnings: result.warnings,
        sampleData: csvData.rows.slice(0, 3), // First 3 rows for review
      },
      message: 'CSV preview completed successfully',
    });
  } catch (error) {
    logger.error('CSV preview error', { error, userId, tableName });
    
    res.status(500).json({
      success: false,
      error: {
        code: 'PREVIEW_ERROR',
        message: 'Failed to preview CSV import',
      },
      meta: {
        timestamp: new Date().toISOString(),
      },
    });
  }
}));

/**
 * GET /api/csv/tables
 * Get available tables for import
 */
router.get('/tables', authenticate, asyncHandler(async (req: AuthenticatedRequest, res) => {
  const userId = req.user!.id;

  try {
    // This is a simplified approach. In production, you'd want to
    // get the actual table list from Prisma or your database
    const tables = [
      {
        name: 'users',
        displayName: 'Users',
        description: 'User accounts and profiles',
        fields: [
          { name: 'id', type: 'string', required: true },
          { name: 'email', type: 'string', required: true },
          { name: 'name', type: 'string', required: false },
          { name: 'role', type: 'string', required: false },
        ],
      },
      {
        name: 'posts',
        displayName: 'Posts',
        description: 'Blog posts and articles',
        fields: [
          { name: 'id', type: 'string', required: true },
          { name: 'title', type: 'string', required: true },
          { name: 'content', type: 'text', required: false },
          { name: 'userId', type: 'string', required: true },
        ],
      },
      {
        name: 'configs',
        displayName: 'Configurations',
        description: 'Application configurations',
        fields: [
          { name: 'id', type: 'string', required: true },
          { name: 'name', type: 'string', required: true },
          { name: 'content', type: 'json', required: true },
          { name: 'userId', type: 'string', required: false },
        ],
      },
    ];

    logger.info('Available tables retrieved', { userId, tableCount: tables.length });

    res.status(200).json({
      success: true,
      data: { tables },
      message: 'Available tables retrieved successfully',
    });
  } catch (error) {
    logger.error('Get tables error', { error, userId });
    
    res.status(500).json({
      success: false,
      error: {
        code: 'GET_TABLES_ERROR',
        message: 'Failed to retrieve available tables',
      },
      meta: {
        timestamp: new Date().toISOString(),
      },
    });
  }
}));

/**
 * GET /api/csv/schema/:tableName
 * Get table schema for field mapping
 */
router.get('/schema/:tableName', authenticate, asyncHandler(async (req: AuthenticatedRequest, res) => {
  const userId = req.user!.id;
  const { tableName } = req.params;

  if (!tableName) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'MISSING_TABLE_NAME',
        message: 'Table name is required',
      },
      meta: {
        timestamp: new Date().toISOString(),
      },
    });
  }

  try {
    const schema = await csvImportService.getTableSchema(tableName);
    
    logger.info('Table schema retrieved', { userId, tableName, fieldCount: schema.fields.length });

    res.status(200).json({
      success: true,
      data: {
        tableName,
        fields: schema.fields,
      },
      message: 'Table schema retrieved successfully',
    });
  } catch (error) {
    logger.error('Get schema error', { error, userId, tableName });
    
    res.status(500).json({
      success: false,
      error: {
        code: 'GET_SCHEMA_ERROR',
        message: 'Failed to retrieve table schema',
      },
      meta: {
        timestamp: new Date().toISOString(),
      },
    });
  }
}));

/**
 * GET /api/csv/health
 * Health check for CSV import service
 */
router.get('/health', authenticate, asyncHandler(async (req: AuthenticatedRequest, res) => {
  const healthStatus = {
    status: 'healthy',
    timestamp: new Date().toISOString(),
    csvImport: {
      available: true,
      supportedFormats: ['csv', 'txt'],
      maxFileSize: '50MB',
      batchSize: 100,
    },
    memory: {
      used: process.memoryUsage(),
    },
  };

  res.status(200).json({
    success: true,
    data: healthStatus,
    message: 'CSV import service is healthy',
  });
}));

export { router as csvImportRoutes };
