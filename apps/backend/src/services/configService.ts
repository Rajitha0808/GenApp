import { configLoader, ConfigError, ConfigValidationError } from '@config-app-generator/shared';
import { logger } from '@/lib/logger';

export class ConfigService {
  /**
   * Load and validate configuration from file
   */
  async loadConfigFromFile(filePath: string) {
    try {
      logger.info(`Loading configuration from file: ${filePath}`);
      const config = configLoader.loadFromFile(filePath);
      logger.info('Configuration loaded successfully', { appName: config.app.name });
      return config;
    } catch (error) {
      if (error instanceof ConfigValidationError) {
        logger.error('Configuration validation failed', {
          errors: error.errors,
          filePath,
        });
        throw new Error(`Configuration validation failed: ${error.message}`);
      }
      
      if (error instanceof ConfigError) {
        logger.error('Configuration loading failed', { error: error.message, filePath });
        throw new Error(`Configuration loading failed: ${error.message}`);
      }
      
      logger.error('Unexpected error loading configuration', { error, filePath });
      throw new Error('Unexpected error loading configuration');
    }
  }

  /**
   * Load and validate configuration from object
   */
  async loadConfigFromObject(configData: any) {
    try {
      logger.info('Loading configuration from object');
      const config = configLoader.loadFromObject(configData);
      logger.info('Configuration loaded successfully', { appName: config.app.name });
      return config;
    } catch (error) {
      if (error instanceof ConfigValidationError) {
        logger.error('Configuration validation failed', { errors: error.errors });
        throw new Error(`Configuration validation failed: ${error.message}`);
      }
      
      if (error instanceof ConfigError) {
        logger.error('Configuration loading failed', { error: error.message });
        throw new Error(`Configuration loading failed: ${error.message}`);
      }
      
      logger.error('Unexpected error loading configuration', { error });
      throw new Error('Unexpected error loading configuration');
    }
  }

  /**
   * Validate configuration without throwing
   */
  validateConfig(configData: any) {
    const result = configLoader.validate(configData);
    
    if (!result.isValid) {
      logger.warn('Configuration validation failed', { errors: result.errors });
    } else {
      logger.info('Configuration validation passed');
    }
    
    return result;
  }

  /**
   * Generate a sample configuration
   */
  generateSampleConfig() {
    return {
      app: {
        name: 'Sample App',
        version: '1.0.0',
        description: 'A sample configuration-driven application',
      },
      components: [
        {
          id: 'home-page',
          type: 'page',
          name: 'HomePage',
          path: '/',
          props: {
            title: 'Welcome to Sample App',
          },
        },
        {
          id: 'header',
          type: 'component',
          name: 'Header',
          props: {
            showNavigation: true,
          },
        },
      ],
      routes: [
        {
          path: '/',
          component: 'home-page',
          method: 'GET',
        },
      ],
      database: {
        type: 'postgresql',
        connection: {
          host: 'localhost',
          port: 5432,
          database: 'sample_app',
          username: 'user',
          password: 'password',
        },
        models: [
          {
            name: 'User',
            fields: {
              id: { type: 'string', required: true },
              email: { type: 'string', required: true },
              name: { type: 'string', required: false },
            },
          },
        ],
      },
      build: {
        outputDir: 'dist',
        publicPath: '/',
        optimization: true,
      },
    };
  }
}

export const configService = new ConfigService();
