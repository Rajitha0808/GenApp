import { configEngine, ConfigValidationResult } from '@config-app-generator/shared';
import { logger } from '@/lib/logger';

export class ConfigEngineService {
  /**
   * Process configuration using the Config Engine
   */
  async processConfig(configData: any): Promise<ConfigValidationResult> {
    try {
      logger.info('Processing configuration with Config Engine');
      
      const result = configEngine.process(configData);
      
      // Log warnings if any
      if (result.warnings.length > 0) {
        logger.warn('Configuration processing generated warnings', {
          warningCount: result.warnings.length,
          warnings: result.warnings.map(w => ({
            path: w.path,
            message: w.message,
            severity: w.severity,
            code: w.code,
          })),
        });
      }

      logger.info('Configuration processing completed', {
        success: result.success,
        fieldsProcessed: result.metadata.fieldsProcessed,
        fieldsProvided: result.metadata.fieldsProvided,
        defaultsApplied: result.metadata.defaultsApplied.length,
        unknownFieldsRemoved: result.metadata.unknownFieldsRemoved.length,
      });

      return result;
    } catch (error) {
      logger.error('Unexpected error in Config Engine service', { error });
      
      // Return a safe fallback result
      return {
        success: false,
        config: configEngine.process({}).config,
        warnings: [{
          path: 'root',
          message: 'Service error occurred, using default configuration',
          severity: 'error',
          code: 'SERVICE_ERROR',
          suggestion: 'Check service logs for details',
        }],
        metadata: {
          processedAt: new Date().toISOString(),
          fieldsProcessed: 0,
          fieldsProvided: 0,
          defaultsApplied: [],
          unknownFieldsRemoved: [],
        },
      };
    }
  }

  /**
   * Validate configuration without processing
   */
  async validateConfig(configData: any): Promise<ConfigValidationResult> {
    try {
      logger.info('Validating configuration with Config Engine');
      
      const result = configEngine.validate(configData);
      
      if (result.warnings.length > 0) {
        logger.info('Configuration validation generated warnings', {
          warningCount: result.warnings.length,
        });
      }

      logger.info('Configuration validation completed', {
        success: result.success,
        warningCount: result.warnings.length,
      });

      return result;
    } catch (error) {
      logger.error('Unexpected error in Config Engine validation', { error });
      
      return {
        success: false,
        config: configEngine.validate({}).config,
        warnings: [{
          path: 'root',
          message: 'Validation service error occurred',
          severity: 'error',
          code: 'VALIDATION_SERVICE_ERROR',
        }],
        metadata: {
          processedAt: new Date().toISOString(),
          fieldsProcessed: 0,
          fieldsProvided: 0,
          defaultsApplied: [],
          unknownFieldsRemoved: [],
        },
      };
    }
  }

  /**
   * Get sample configuration for testing
   */
  getSampleConfig(): any {
    return {
      appName: 'Sample Application',
      version: '1.0.0',
      description: 'A sample configuration for testing',
      database: {
        type: 'postgresql',
        connection: {
          host: 'localhost',
          port: 5432,
          database: 'sample_db',
          username: 'user',
          password: 'password',
        },
        tables: [
          {
            name: 'users',
            fields: [
              {
                name: 'id',
                type: 'uuid',
                required: true,
                nullable: false,
                unique: true,
              },
              {
                name: 'email',
                type: 'string',
                required: true,
                nullable: false,
                unique: true,
                indexed: true,
              },
              {
                name: 'name',
                type: 'string',
                required: false,
                nullable: true,
              },
              {
                name: 'created_at',
                type: 'date',
                required: true,
                nullable: false,
                default: 'now()',
              },
            ],
            primaryKey: 'id',
            indexes: ['email'],
          },
          {
            name: 'posts',
            fields: [
              {
                name: 'id',
                type: 'uuid',
                required: true,
                nullable: false,
                unique: true,
              },
              {
                name: 'title',
                type: 'string',
                required: true,
                nullable: false,
              },
              {
                name: 'content',
                type: 'text',
                required: false,
                nullable: true,
              },
              {
                name: 'user_id',
                type: 'uuid',
                required: true,
                nullable: false,
              },
              {
                name: 'created_at',
                type: 'date',
                required: true,
                nullable: false,
                default: 'now()',
              },
            ],
            primaryKey: 'id',
            relationships: [
              {
                type: 'belongsTo',
                target: 'users',
                foreignKey: 'user_id',
              },
            ],
          },
        ],
      },
      ui: [
        {
          id: 'home-page',
          type: 'page',
          name: 'HomePage',
          path: '/',
          props: {
            title: 'Welcome to Sample App',
          },
          styling: {
            theme: 'default',
            responsive: true,
          },
        },
        {
          id: 'users-table',
          type: 'table',
          name: 'UsersTable',
          path: '/users',
          props: {
            dataSource: 'users',
            columns: ['id', 'email', 'name', 'created_at'],
          },
        },
        {
          id: 'user-form',
          type: 'form',
          name: 'UserForm',
          path: '/users/new',
          props: {
            targetTable: 'users',
            fields: ['email', 'name'],
          },
        },
      ],
      api: [
        {
          id: 'get-users',
          path: '/api/users',
          method: 'GET',
          validation: {
            query: {
              page: 'number',
              limit: 'number',
              search: 'string',
            },
          },
          responses: {
            success: {
              statusCode: 200,
              schema: {
                users: 'array',
                total: 'number',
                page: 'number',
              },
            },
          },
        },
        {
          id: 'create-user',
          path: '/api/users',
          method: 'POST',
          validation: {
            body: {
              email: 'string',
              name: 'string',
            },
          },
          responses: {
            created: {
              statusCode: 201,
              schema: {
                user: 'object',
                id: 'string',
              },
            },
          },
        },
        {
          id: 'get-user',
          path: '/api/users/:id',
          method: 'GET',
          validation: {
            params: {
              id: 'string',
            },
          },
          responses: {
            success: {
              statusCode: 200,
              schema: {
                user: 'object',
              },
            },
          },
        },
      ],
      auth: {
        enabled: true,
        type: 'jwt',
        providers: ['local', 'google'],
      },
      deployment: {
        environment: 'development',
        port: 3000,
        host: 'localhost',
        ssl: false,
      },
      features: {
        logging: true,
        monitoring: false,
        caching: true,
        i18n: false,
      },
    };
  }

  /**
   * Get configuration schema information
   */
  getSchemaInfo(): any {
    return {
      version: '1.0.0',
      description: 'Config Engine Schema for Application Generation',
      sections: [
        {
          name: 'app',
          description: 'Basic application information',
          required: ['appName'],
          optional: ['version', 'description'],
        },
        {
          name: 'database',
          description: 'Database configuration and schema',
          required: [],
          optional: ['type', 'connection', 'tables', 'migrations'],
        },
        {
          name: 'ui',
          description: 'UI components and pages',
          required: [],
          optional: ['ui'],
        },
        {
          name: 'api',
          description: 'API endpoints and routes',
          required: [],
          optional: ['api'],
        },
        {
          name: 'auth',
          description: 'Authentication configuration',
          required: [],
          optional: ['auth'],
        },
        {
          name: 'deployment',
          description: 'Deployment settings',
          required: [],
          optional: ['deployment'],
        },
        {
          name: 'features',
          description: 'Feature flags and settings',
          required: [],
          optional: ['features'],
        },
      ],
      fieldTypes: {
        string: 'Text values',
        number: 'Numeric values',
        boolean: 'True/false values',
        date: 'Date/time values',
        json: 'JSON objects',
        text: 'Long text content',
        uuid: 'Unique identifiers',
      },
      componentTypes: {
        page: 'Full page components',
        component: 'Reusable components',
        layout: 'Layout components',
        form: 'Form components',
        table: 'Data table components',
        chart: 'Data visualization components',
        modal: 'Modal/popup components',
      },
      apiMethods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
      databaseTypes: ['postgresql', 'mysql', 'sqlite'],
      authTypes: ['jwt', 'oauth', 'session'],
    };
  }
}

export const configEngineService = new ConfigEngineService();
