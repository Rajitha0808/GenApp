import { PrismaClient } from '@prisma/client';
import { z } from 'zod';
import { logger } from '@/lib/logger';
import { AppConfig, Table, TableField } from '@config-app-generator/shared';

export interface GeneratedEndpoint {
  path: string;
  method: string;
  description: string;
  table: string;
  validation?: z.ZodSchema;
}

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: any;
  };
  meta?: {
    total?: number;
    page?: number;
    limit?: number;
    timestamp: string;
  };
}

export class DynamicApiGenerator {
  private prisma: PrismaClient;
  private tableSchemas: Map<string, Table> = new Map();
  private validationSchemas: Map<string, z.ZodSchema> = new Map();

  constructor(prisma: PrismaClient) {
    this.prisma = prisma;
  }

  /**
   * Initialize the API generator with configuration
   */
  async initialize(config: AppConfig): Promise<void> {
    logger.info('Initializing Dynamic API Generator');
    
    if (!config.database?.tables || config.database.tables.length === 0) {
      logger.warn('No tables found in configuration');
      return;
    }

    // Process each table
    for (const table of config.database.tables) {
      this.tableSchemas.set(table.name, table);
      this.validationSchemas.set(table.name, this.createValidationSchema(table));
    }

    logger.info(`Initialized ${this.tableSchemas.size} tables for dynamic API`);
  }

  /**
   * Create Zod validation schema from table definition
   */
  private createValidationSchema(table: Table): z.ZodSchema {
    const fieldSchemas: Record<string, z.ZodTypeAny> = {};

    for (const field of table.fields) {
      let fieldSchema: z.ZodTypeAny;

      switch (field.type) {
        case 'string':
          fieldSchema = z.string();
          break;
        case 'number':
          fieldSchema = z.number();
          break;
        case 'boolean':
          fieldSchema = z.boolean();
          break;
        case 'date':
          fieldSchema = z.string().datetime().or(z.date());
          break;
        case 'json':
          fieldSchema = z.record(z.any());
          break;
        case 'text':
          fieldSchema = z.string();
          break;
        case 'uuid':
          fieldSchema = z.string().uuid();
          break;
        default:
          fieldSchema = z.any();
      }

      // Apply constraints
      if (field.required && !field.nullable) {
        fieldSchema = fieldSchema;
      } else if (!field.required || field.nullable) {
        fieldSchema = fieldSchema.optional().nullable();
      }

      // Apply default values
      if (field.default !== undefined) {
        fieldSchema = fieldSchema.default(field.default);
      }

      fieldSchemas[field.name] = fieldSchema;
    }

    return z.object(fieldSchemas);
  }

  /**
   * Generate all CRUD endpoints for all tables
   */
  generateEndpoints(): GeneratedEndpoint[] {
    const endpoints: GeneratedEndpoint[] = [];

    for (const tableName of this.tableSchemas.keys()) {
      const tableEndpoints = this.generateTableEndpoints(tableName);
      endpoints.push(...tableEndpoints);
    }

    return endpoints;
  }

  /**
   * Generate CRUD endpoints for a specific table
   */
  private generateTableEndpoints(tableName: string): GeneratedEndpoint[] {
    const table = this.tableSchemas.get(tableName);
    if (!table) {
      throw new Error(`Table ${tableName} not found`);
    }

    return [
      {
        path: `/api/${tableName}`,
        method: 'GET',
        description: `List all ${tableName} records`,
        table: tableName,
      },
      {
        path: `/api/${tableName}`,
        method: 'POST',
        description: `Create a new ${tableName} record`,
        table: tableName,
        validation: this.validationSchemas.get(tableName),
      },
      {
        path: `/api/${tableName}/:id`,
        method: 'GET',
        description: `Get a specific ${tableName} record`,
        table: tableName,
      },
      {
        path: `/api/${tableName}/:id`,
        method: 'PUT',
        description: `Update a specific ${tableName} record`,
        table: tableName,
        validation: this.validationSchemas.get(tableName),
      },
      {
        path: `/api/${tableName}/:id`,
        method: 'DELETE',
        description: `Delete a specific ${tableName} record`,
        table: tableName,
      },
    ];
  }

  /**
   * Generate Express router for dynamic endpoints
   */
  generateRouter(): any {
    const { Router } = require('express');
    const router = Router();

    // Generate routes for each table
    for (const tableName of this.tableSchemas.keys()) {
      this.registerTableRoutes(router, tableName);
    }

    // Add API documentation endpoint
    router.get('/docs', this.generateDocumentation.bind(this));

    return router;
  }

  /**
   * Register CRUD routes for a specific table
   */
  private registerTableRoutes(router: any, tableName: string): void {
    const table = this.tableSchemas.get(tableName);
    const validationSchema = this.validationSchemas.get(tableName);

    if (!table) {
      logger.error(`Table ${tableName} not found during route registration`);
      return;
    }

    logger.info(`Registering CRUD routes for table: ${tableName}`);

    // GET /api/:table - List all records
    router.get(`/${tableName}`, async (req: any, res: any) => {
      try {
        const { page = 1, limit = 10, sort, order = 'asc', ...filters } = req.query;
        
        const skip = (Number(page) - 1) * Number(limit);
        const take = Number(limit);
        
        const where: any = this.buildWhereClause(filters, table);
        const orderBy: any = sort ? { [sort as string]: order } : undefined;

        const [records, total] = await Promise.all([
          this.prisma[tableName].findMany({
            where,
            skip,
            take,
            orderBy,
          }),
          this.prisma[tableName].count({ where }),
        ]);

        const response: ApiResponse = {
          success: true,
          data: records,
          meta: {
            total,
            page: Number(page),
            limit: Number(limit),
            timestamp: new Date().toISOString(),
          },
        };

        res.json(response);
      } catch (error) {
        this.handleError(res, error, 'LIST_ERROR');
      }
    });

    // POST /api/:table - Create record
    router.post(`/${tableName}`, async (req: any, res: any) => {
      try {
        // Validate input
        if (validationSchema) {
          const validationResult = validationSchema.safeParse(req.body);
          if (!validationResult.success) {
            const response: ApiResponse = {
              success: false,
              error: {
                code: 'VALIDATION_ERROR',
                message: 'Validation failed',
                details: validationResult.error.errors,
              },
              meta: {
                timestamp: new Date().toISOString(),
              },
            };
            return res.status(400).json(response);
          }
        }

        const record = await this.prisma[tableName].create({
          data: req.body,
        });

        const response: ApiResponse = {
          success: true,
          data: record,
          meta: {
            timestamp: new Date().toISOString(),
          },
        };

        res.status(201).json(response);
      } catch (error) {
        this.handleError(res, error, 'CREATE_ERROR');
      }
    });

    // GET /api/:table/:id - Get specific record
    router.get(`/${tableName}/:id`, async (req: any, res: any) => {
      try {
        const { id } = req.params;
        
        const record = await this.prisma[tableName].findUnique({
          where: { id },
        });

        if (!record) {
          const response: ApiResponse = {
            success: false,
            error: {
              code: 'NOT_FOUND',
              message: `${tableName} record not found`,
            },
            meta: {
              timestamp: new Date().toISOString(),
            },
          };
          return res.status(404).json(response);
        }

        const response: ApiResponse = {
          success: true,
          data: record,
          meta: {
            timestamp: new Date().toISOString(),
          },
        };

        res.json(response);
      } catch (error) {
        this.handleError(res, error, 'GET_ERROR');
      }
    });

    // PUT /api/:table/:id - Update record
    router.put(`/${tableName}/:id`, async (req: any, res: any) => {
      try {
        const { id } = req.params;

        // Validate input
        if (validationSchema) {
          const validationResult = validationSchema.safeParse(req.body);
          if (!validationResult.success) {
            const response: ApiResponse = {
              success: false,
              error: {
                code: 'VALIDATION_ERROR',
                message: 'Validation failed',
                details: validationResult.error.errors,
              },
              meta: {
                timestamp: new Date().toISOString(),
              },
            };
            return res.status(400).json(response);
          }
        }

        // Check if record exists
        const existingRecord = await this.prisma[tableName].findUnique({
          where: { id },
        });

        if (!existingRecord) {
          const response: ApiResponse = {
            success: false,
            error: {
              code: 'NOT_FOUND',
              message: `${tableName} record not found`,
            },
            meta: {
              timestamp: new Date().toISOString(),
            },
          };
          return res.status(404).json(response);
        }

        const record = await this.prisma[tableName].update({
          where: { id },
          data: req.body,
        });

        const response: ApiResponse = {
          success: true,
          data: record,
          meta: {
            timestamp: new Date().toISOString(),
          },
        };

        res.json(response);
      } catch (error) {
        this.handleError(res, error, 'UPDATE_ERROR');
      }
    });

    // DELETE /api/:table/:id - Delete record
    router.delete(`/${tableName}/:id`, async (req: any, res: any) => {
      try {
        const { id } = req.params;

        // Check if record exists
        const existingRecord = await this.prisma[tableName].findUnique({
          where: { id },
        });

        if (!existingRecord) {
          const response: ApiResponse = {
            success: false,
            error: {
              code: 'NOT_FOUND',
              message: `${tableName} record not found`,
            },
            meta: {
              timestamp: new Date().toISOString(),
            },
          };
          return res.status(404).json(response);
        }

        await this.prisma[tableName].delete({
          where: { id },
        });

        const response: ApiResponse = {
          success: true,
          data: { message: `${tableName} record deleted successfully` },
          meta: {
            timestamp: new Date().toISOString(),
          },
        };

        res.json(response);
      } catch (error) {
        this.handleError(res, error, 'DELETE_ERROR');
      }
    });
  }

  /**
   * Build Prisma where clause from query filters
   */
  private buildWhereClause(filters: any, table: Table): any {
    const where: any = {};

    for (const [key, value] of Object.entries(filters)) {
      const field = table.fields.find(f => f.name === key);
      
      if (!field) {
        continue; // Skip unknown fields
      }

      if (value !== undefined && value !== null && value !== '') {
        switch (field.type) {
          case 'string':
          case 'text':
            where[key] = { contains: value as string, mode: 'insensitive' };
            break;
          case 'number':
            where[key] = Number(value);
            break;
          case 'boolean':
            where[key] = value === 'true';
            break;
          case 'date':
            where[key] = { contains: value as string };
            break;
          default:
            where[key] = value;
        }
      }
    }

    return where;
  }

  /**
   * Handle API errors consistently
   */
  private handleError(res: any, error: any, errorCode: string): void {
    logger.error(`Dynamic API Error: ${errorCode}`, { error });

    let statusCode = 500;
    let message = 'Internal server error';
    let details: any = undefined;

    if (error instanceof Error) {
      if (error.message.includes('Record to update not found')) {
        statusCode = 404;
        message = 'Record not found';
      } else if (error.message.includes('Unique constraint')) {
        statusCode = 409;
        message = 'Duplicate record';
      } else if (error.message.includes('Foreign key constraint')) {
        statusCode = 400;
        message = 'Invalid reference';
      } else if (error.message.includes('Invalid value')) {
        statusCode = 400;
        message = 'Invalid data provided';
      }
    }

    const response: ApiResponse = {
      success: false,
      error: {
        code: errorCode,
        message,
        details: process.env.NODE_ENV === 'development' ? error : undefined,
      },
      meta: {
        timestamp: new Date().toISOString(),
      },
    };

    res.status(statusCode).json(response);
  }

  /**
   * Generate API documentation
   */
  private async generateDocumentation(req: any, res: any): Promise<void> {
    const endpoints = this.generateEndpoints();
    const tables = Array.from(this.tableSchemas.values());

    const documentation = {
      title: 'Dynamic API Documentation',
      version: '1.0.0',
      generatedAt: new Date().toISOString(),
      tables: tables.map(table => ({
        name: table.name,
        fields: table.fields.map(field => ({
          name: field.name,
          type: field.type,
          required: field.required,
          nullable: field.nullable,
          default: field.default,
          unique: field.unique,
          indexed: field.indexed,
        })),
      })),
      endpoints: endpoints.map(endpoint => ({
        path: endpoint.path,
        method: endpoint.method,
        description: endpoint.description,
        table: endpoint.table,
        hasValidation: !!endpoint.validation,
      })),
    };

    const response: ApiResponse = {
      success: true,
      data: documentation,
      meta: {
        timestamp: new Date().toISOString(),
      },
    };

    res.json(response);
  }

  /**
   * Get table information
   */
  getTableInfo(tableName: string): Table | undefined {
    return this.tableSchemas.get(tableName);
  }

  /**
   * Get all table names
   */
  getTableNames(): string[] {
    return Array.from(this.tableSchemas.keys());
  }

  /**
   * Check if table exists
   */
  tableExists(tableName: string): boolean {
    return this.tableSchemas.has(tableName);
  }

  /**
   * Get validation schema for table
   */
  getValidationSchema(tableName: string): z.ZodSchema | undefined {
    return this.validationSchemas.get(tableName);
  }
}
