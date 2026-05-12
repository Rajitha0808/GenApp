import { Request, Response, NextFunction } from 'express';
import { DynamicApiGenerator } from '@/services/dynamicApiGenerator';
import { getDatabase } from '@/lib/database';
import { logger } from '@/lib/logger';
import { configEngineService } from '@/services/configEngineService';

export interface DynamicRoutesOptions {
  configPath?: string;
  autoReload?: boolean;
  reloadInterval?: number;
}

export class DynamicRoutesMiddleware {
  private apiGenerator: DynamicApiGenerator;
  private router: any;
  private options: DynamicRoutesOptions;
  private reloadTimer?: NodeJS.Timeout;

  constructor(options: DynamicRoutesOptions = {}) {
    this.options = {
      autoReload: false,
      reloadInterval: 60000, // 1 minute
      ...options,
    };

    const prisma = getDatabase();
    this.apiGenerator = new DynamicApiGenerator(prisma);
    this.router = null;
  }

  /**
   * Initialize dynamic routes middleware
   */
  async initialize(): Promise<void> {
    logger.info('Initializing Dynamic Routes Middleware');

    try {
      // Load configuration
      const config = await this.loadConfiguration();
      
      // Initialize API generator
      await this.apiGenerator.initialize(config);
      
      // Generate router
      this.router = this.apiGenerator.generateRouter();
      
      // Setup auto-reload if enabled
      if (this.options.autoReload) {
        this.setupAutoReload();
      }

      logger.info('Dynamic Routes Middleware initialized successfully');
    } catch (error) {
      logger.error('Failed to initialize Dynamic Routes Middleware', { error });
      throw error;
    }
  }

  /**
   * Express middleware function
   */
  middleware() {
    return async (req: Request, res: Response, next: NextFunction) => {
      // If router is not initialized, try to initialize it
      if (!this.router) {
        try {
          await this.initialize();
        } catch (error) {
          logger.error('Failed to initialize router during request', { error });
          return res.status(500).json({
            success: false,
            error: {
              code: 'ROUTER_NOT_INITIALIZED',
              message: 'Dynamic API router is not available',
            },
            meta: {
              timestamp: new Date().toISOString(),
            },
          });
        }
      }

      // If we have a router, use it
      if (this.router) {
        return this.router(req, res, next);
      }

      // Fallback to next middleware
      next();
    };
  }

  /**
   * Load configuration from file or service
   */
  private async loadConfiguration(): Promise<any> {
    if (this.options.configPath) {
      // Load from file path
      const configService = (await import('@/services/configService')).configService;
      return await configService.loadConfigFromFile(this.options.configPath);
    } else {
      // Load from sample configuration
      return configEngineService.getSampleConfig();
    }
  }

  /**
   * Setup automatic configuration reloading
   */
  private setupAutoReload(): void {
    if (!this.options.reloadInterval) {
      return;
    }

    this.reloadTimer = setInterval(async () => {
      try {
        logger.info('Reloading dynamic API configuration');
        
        // Load new configuration
        const config = await this.loadConfiguration();
        
        // Reinitialize API generator
        await this.apiGenerator.initialize(config);
        
        // Generate new router
        this.router = this.apiGenerator.generateRouter();
        
        logger.info('Dynamic API configuration reloaded successfully');
      } catch (error) {
        logger.error('Failed to reload dynamic API configuration', { error });
        // Don't throw error, just log it and continue with existing router
      }
    }, this.options.reloadInterval);
  }

  /**
   * Stop auto-reload timer
   */
  stopAutoReload(): void {
    if (this.reloadTimer) {
      clearInterval(this.reloadTimer);
      this.reloadTimer = undefined;
    }
  }

  /**
   * Get current API generator instance
   */
  getApiGenerator(): DynamicApiGenerator {
    return this.apiGenerator;
  }

  /**
   * Get current router
   */
  getRouter(): any {
    return this.router;
  }

  /**
   * Manually reload configuration
   */
  async reload(): Promise<void> {
    logger.info('Manual reload of dynamic API configuration');
    
    const config = await this.loadConfiguration();
    await this.apiGenerator.initialize(config);
    this.router = this.apiGenerator.generateRouter();
    
    logger.info('Dynamic API configuration manually reloaded');
  }

  /**
   * Get API status and statistics
   */
  getStatus(): any {
    const tableNames = this.apiGenerator.getTableNames();
    const endpoints = this.apiGenerator.generateEndpoints();

    return {
      initialized: !!this.router,
      tables: {
        count: tableNames.length,
        names: tableNames,
      },
      endpoints: {
        count: endpoints.length,
        details: endpoints,
      },
      autoReload: {
        enabled: this.options.autoReload,
        interval: this.options.reloadInterval,
      },
      timestamp: new Date().toISOString(),
    };
  }
}

/**
 * Create and configure dynamic routes middleware
 */
export function createDynamicRoutes(options: DynamicRoutesOptions = {}): DynamicRoutesMiddleware {
  return new DynamicRoutesMiddleware(options);
}

/**
 * Express middleware factory
 */
export function dynamicRoutesMiddleware(options: DynamicRoutesOptions = {}) {
  const middleware = createDynamicRoutes(options);
  
  // Initialize asynchronously
  middleware.initialize().catch(error => {
    logger.error('Failed to initialize dynamic routes middleware', { error });
  });

  return middleware.middleware();
}
