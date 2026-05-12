import { z } from 'zod';
import { 
  AppConfigSchema, 
  AppConfig, 
  ConfigWarning, 
  ConfigValidationResult 
} from '../types/configEngine';

export class ConfigEngine {
  private warnings: ConfigWarning[] = [];
  private defaultsApplied: string[] = [];
  private unknownFieldsRemoved: string[] = [];
  private fieldsProvided: number = 0;

  /**
   * Process and validate configuration safely
   */
  process(input: unknown): ConfigValidationResult {
    this.resetState();
    
    const startTime = new Date();
    
    try {
      // Count provided fields
      this.countProvidedFields(input);
      
      // Clean and preprocess input
      const cleanedInput = this.preprocessInput(input);
      
      // Validate with defaults
      const result = AppConfigSchema.safeParse(cleanedInput);
      
      if (!result.success) {
        // Handle validation errors as warnings
        this.handleValidationErrors(result.error);
        
        // Try to get partial data
        const partialConfig = this.extractPartialData(cleanedInput);
        return this.createResult(false, partialConfig, startTime);
      }
      
      return this.createResult(true, result.data, startTime);
      
    } catch (error) {
      this.addWarning('root', 'Unexpected error during processing', 'error', 'UNEXPECTED_ERROR');
      
      // Return default config as fallback
      const defaultConfig = AppConfigSchema.parse({});
      return this.createResult(false, defaultConfig, startTime);
    }
  }

  /**
   * Validate configuration without processing
   */
  validate(input: unknown): ConfigValidationResult {
    this.resetState();
    
    const startTime = new Date();
    
    try {
      this.countProvidedFields(input);
      const cleanedInput = this.preprocessInput(input);
      
      const result = AppConfigSchema.safeParse(cleanedInput);
      
      if (!result.success) {
        this.handleValidationErrors(result.error);
        const partialConfig = this.extractPartialData(cleanedInput);
        return this.createResult(false, partialConfig, startTime);
      }
      
      return this.createResult(true, result.data, startTime);
      
    } catch (error) {
      this.addWarning('root', 'Validation failed unexpectedly', 'error', 'VALIDATION_ERROR');
      const defaultConfig = AppConfigSchema.parse({});
      return this.createResult(false, defaultConfig, startTime);
    }
  }

  /**
   * Get only the warnings from the last processing
   */
  getWarnings(): ConfigWarning[] {
    return [...this.warnings];
  }

  /**
   * Reset internal state
   */
  private resetState(): void {
    this.warnings = [];
    this.defaultsApplied = [];
    this.unknownFieldsRemoved = [];
    this.fieldsProvided = 0;
  }

  /**
   * Count provided fields for metadata
   */
  private countProvidedFields(input: unknown): void {
    if (typeof input === 'object' && input !== null) {
      this.fieldsProvided = this.countObjectKeys(input);
    }
  }

  /**
   * Recursively count object keys
   */
  private countObjectKeys(obj: any): number {
    let count = 0;
    
    for (const key in obj) {
      if (obj.hasOwnProperty(key)) {
        count++;
        if (typeof obj[key] === 'object' && obj[key] !== null && !Array.isArray(obj[key])) {
          count += this.countObjectKeys(obj[key]);
        }
      }
    }
    
    return count;
  }

  /**
   * Preprocess input to handle edge cases
   */
  private preprocessInput(input: unknown): any {
    if (input === null || input === undefined) {
      this.addWarning('root', 'Input is null or undefined, using defaults', 'warning', 'NULL_INPUT');
      return {};
    }

    if (typeof input !== 'object') {
      this.addWarning('root', 'Input is not an object, using defaults', 'warning', 'INVALID_TYPE');
      return {};
    }

    // Remove unknown fields and handle special cases
    return this.cleanObject(input);
  }

  /**
   * Clean object by removing unknown fields and fixing data types
   */
  private cleanObject(obj: any, path: string = ''): any {
    if (Array.isArray(obj)) {
      return obj.map((item, index) => 
        this.cleanObject(item, `${path}[${index}]`)
      );
    }

    if (typeof obj !== 'object' || obj === null) {
      return obj;
    }

    const cleaned: any = {};
    
    for (const key in obj) {
      if (obj.hasOwnProperty(key)) {
        const currentPath = path ? `${path}.${key}` : key;
        
        // Check if this key is known in the schema
        if (this.isKnownField(currentPath)) {
          cleaned[key] = this.cleanObject(obj[key], currentPath);
        } else {
          this.unknownFieldsRemoved.push(currentPath);
          this.addWarning(
            currentPath, 
            `Unknown field '${key}' will be ignored`, 
            'info', 
            'UNKNOWN_FIELD',
            'Remove this field or add it to the schema'
          );
        }
      }
    }
    
    return cleaned;
  }

  /**
   * Check if a field path is known in the schema
   */
  private isKnownField(path: string): boolean {
    const knownPaths = [
      'appName', 'version', 'description',
      'database.type', 'database.connection', 'database.tables', 'database.migrations',
      'database.connection.host', 'database.connection.port', 'database.connection.database',
      'database.connection.username', 'database.connection.password', 'database.connection.url',
      'ui', 'api',
      'auth.enabled', 'auth.type', 'auth.secret', 'auth.providers',
      'deployment.environment', 'deployment.port', 'deployment.host', 'deployment.ssl',
      'features.logging', 'features.monitoring', 'features.caching', 'features.i18n'
    ];
    
    // Check for array items
    if (path.includes('[0]') || path.includes('.')) {
      const basePath = path.split('.')[0];
      return knownPaths.some(known => known.startsWith(basePath));
    }
    
    return knownPaths.includes(path) || knownPaths.some(known => path.startsWith(known + '.'));
  }

  /**
   * Handle Zod validation errors
   */
  private handleValidationErrors(error: z.ZodError): void {
    for (const issue of error.issues) {
      const path = issue.path.join('.');
      
      switch (issue.code) {
        case 'invalid_type':
          this.handleInvalidTypeError(issue, path);
          break;
        case 'invalid_enum_value':
          this.handleInvalidEnumError(issue, path);
          break;
        case 'too_small':
          this.handleTooSmallError(issue, path);
          break;
        case 'invalid_literal':
          this.addWarning(path, `Invalid literal value: ${issue.received}`, 'warning', 'INVALID_LITERAL');
          break;
        default:
          this.addWarning(path, issue.message, 'warning', 'VALIDATION_WARNING');
      }
    }
  }

  /**
   * Handle type errors
   */
  private handleInvalidTypeError(issue: any, path: string): void {
    const expected = issue.expected;
    const received = issue.received;
    
    if (received === 'undefined') {
      this.defaultsApplied.push(path);
      this.addWarning(
        path, 
        `Missing field, using default value`, 
        'info', 
        'MISSING_FIELD',
        `Consider adding this field with a value of type ${expected}`
      );
    } else {
      this.addWarning(
        path, 
        `Invalid type: expected ${expected}, got ${received}`, 
        'warning', 
        'INVALID_TYPE',
        `Change the value to type ${expected}`
      );
    }
  }

  /**
   * Handle enum errors
   */
  private handleInvalidEnumError(issue: any, path: string): void {
    const options = issue.options;
    const received = issue.received;
    
    this.addWarning(
      path, 
      `Invalid enum value: ${received}. Valid options: ${options.join(', ')}`, 
      'warning', 
      'INVALID_ENUM',
      `Use one of the valid options: ${options.join(', ')}`
    );
  }

  /**
   * Handle minimum size errors
   */
  private handleTooSmallError(issue: any, path: string): void {
    const minimum = issue.minimum;
    const type = issue.type;
    
    this.addWarning(
      path, 
      `Value is too small. Minimum ${type} is ${minimum}`, 
      'warning', 
      'TOO_SMALL',
      `Increase the value to at least ${minimum}`
    );
  }

  /**
   * Extract partial data when validation fails
   */
  private extractPartialData(input: any): AppConfig {
    try {
      // Try to get as much valid data as possible
      const partial = this.extractValidData(input);
      return AppConfigSchema.parse(partial);
    } catch {
      // If everything fails, return defaults
      return AppConfigSchema.parse({});
    }
  }

  /**
   * Extract valid data from input
   */
  private extractValidData(input: any): any {
    const result: any = {};
    
    if (typeof input !== 'object' || input === null) {
      return result;
    }

    // Extract known fields with basic validation
    if (typeof input.appName === 'string' && input.appName.trim()) {
      result.appName = input.appName;
    }

    if (typeof input.version === 'string' && input.version.trim()) {
      result.version = input.version;
    }

    if (typeof input.description === 'string') {
      result.description = input.description;
    }

    // Extract database config
    if (input.database && typeof input.database === 'object') {
      result.database = this.extractDatabaseConfig(input.database);
    }

    // Extract UI config
    if (Array.isArray(input.ui)) {
      result.ui = input.ui.filter(item => 
        typeof item === 'object' && item !== null && item.id && item.type && item.name
      );
    }

    // Extract API config
    if (Array.isArray(input.api)) {
      result.api = input.api.filter(item => 
        typeof item === 'object' && item !== null && item.id && item.path && item.method
      );
    }

    return result;
  }

  /**
   * Extract database configuration
   */
  private extractDatabaseConfig(db: any): any {
    const result: any = {};

    if (typeof db.type === 'string') {
      result.type = db.type;
    }

    if (db.connection && typeof db.connection === 'object') {
      result.connection = { ...db.connection };
    }

    if (Array.isArray(db.tables)) {
      result.tables = db.tables.filter(table => 
        typeof table === 'object' && table !== null && table.name
      );
    }

    return result;
  }

  /**
   * Add a warning
   */
  private addWarning(path: string, message: string, severity: ConfigWarning['severity'], code: string, suggestion?: string): void {
    this.warnings.push({
      path,
      message,
      severity,
      code,
      suggestion,
    });
  }

  /**
   * Create the final result object
   */
  private createResult(success: boolean, config: AppConfig, startTime: Date): ConfigValidationResult {
    const fieldsProcessed = this.countObjectKeys(config);
    
    return {
      success,
      config,
      warnings: [...this.warnings],
      metadata: {
        processedAt: startTime.toISOString(),
        fieldsProcessed,
        fieldsProvided: this.fieldsProvided,
        defaultsApplied: [...this.defaultsApplied],
        unknownFieldsRemoved: [...this.unknownFieldsRemoved],
      },
    };
  }
}

// Export singleton instance
export const configEngine = new ConfigEngine();
