import { readFileSync, existsSync } from 'fs';
import { resolve } from 'path';
import { AppConfig, AppConfigSchema, ConfigLoaderOptions, ValidationError } from '../types/config';

export class ConfigLoader {
  private options: ConfigLoaderOptions;

  constructor(options: ConfigLoaderOptions = {}) {
    this.options = {
      strict: true,
      allowUnknownKeys: false,
      validateOnLoad: true,
      ...options,
    };
  }

  /**
   * Load configuration from a JSON file
   */
  loadFromFile(filePath: string): AppConfig {
    const resolvedPath = resolve(filePath);
    
    if (!existsSync(resolvedPath)) {
      throw new ConfigError(`Configuration file not found: ${resolvedPath}`);
    }

    try {
      const fileContent = readFileSync(resolvedPath, 'utf-8');
      const config = JSON.parse(fileContent);
      
      return this.validateAndParse(config);
    } catch (error) {
      if (error instanceof ConfigError) {
        throw error;
      }
      
      if (error instanceof SyntaxError) {
        throw new ConfigError(`Invalid JSON in configuration file: ${error.message}`);
      }
      
      throw new ConfigError(`Failed to load configuration: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Load configuration from a JSON object
   */
  loadFromObject(config: unknown): AppConfig {
    return this.validateAndParse(config);
  }

  /**
   * Validate and parse configuration
   */
  private validateAndParse(config: unknown): AppConfig {
    if (!this.options.validateOnLoad) {
      return config as AppConfig;
    }

    const result = AppConfigSchema.safeParse(config);
    
    if (!result.success) {
      const errors: ValidationError[] = result.error.errors.map(err => ({
        path: err.path.join('.'),
        message: err.message,
        code: err.code,
      }));
      
      throw new ConfigValidationError('Configuration validation failed', errors);
    }

    return result.data;
  }

  /**
   * Validate configuration without throwing
   */
  validate(config: unknown): { isValid: boolean; errors?: ValidationError[] } {
    const result = AppConfigSchema.safeParse(config);
    
    if (!result.success) {
      const errors: ValidationError[] = result.error.errors.map(err => ({
        path: err.path.join('.'),
        message: err.message,
        code: err.code,
      }));
      
      return { isValid: false, errors };
    }

    return { isValid: true };
  }
}

export class ConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ConfigError';
  }
}

export class ConfigValidationError extends ConfigError {
  public readonly errors: ValidationError[];

  constructor(message: string, errors: ValidationError[]) {
    super(message);
    this.name = 'ConfigValidationError';
    this.errors = errors;
  }
}

export const configLoader = new ConfigLoader();
