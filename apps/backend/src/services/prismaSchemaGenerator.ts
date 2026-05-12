import { writeFileSync, readFileSync, existsSync, mkdirSync } from 'fs';
import { join } from 'path';
import { execSync } from 'child_process';
import { AppConfig, Table, TableField } from '@config-app-generator/shared';
import { logger } from '@/lib/logger';

export interface SchemaGenerationOptions {
  outputDir?: string;
  schemaFileName?: string;
  backupExisting?: boolean;
  runMigrations?: boolean;
  forceOverwrite?: boolean;
}

export interface SchemaGenerationResult {
  success: boolean;
  schemaPath: string;
  tablesGenerated: number;
  warnings: string[];
  errors: string[];
  migrationRun?: boolean;
  backupPath?: string;
}

export interface FieldMapping {
  configType: string;
  prismaType: string;
  hasDefault?: boolean;
  defaultValue?: string;
  warnings?: string[];
}

export class PrismaSchemaGenerator {
  private readonly defaultOptions: SchemaGenerationOptions = {
    outputDir: './prisma',
    schemaFileName: 'schema.prisma',
    backupExisting: true,
    runMigrations: false,
    forceOverwrite: false,
  };

  private readonly typeMappings: Record<string, FieldMapping> = {
    'string': {
      configType: 'string',
      prismaType: 'String',
    },
    'text': {
      configType: 'text',
      prismaType: 'String',
    },
    'number': {
      configType: 'number',
      prismaType: 'Float',
    },
    'integer': {
      configType: 'integer',
      prismaType: 'Int',
    },
    'boolean': {
      configType: 'boolean',
      prismaType: 'Boolean',
    },
    'date': {
      configType: 'date',
      prismaType: 'DateTime',
    },
    'datetime': {
      configType: 'datetime',
      prismaType: 'DateTime',
    },
    'json': {
      configType: 'json',
      prismaType: 'Json',
    },
    'uuid': {
      configType: 'uuid',
      prismaType: 'String',
      warnings: ['Consider using @db.Uuid for native UUID support'],
    },
    'email': {
      configType: 'email',
      prismaType: 'String',
      warnings: ['Consider adding validation for email format'],
    },
    'url': {
      configType: 'url',
      prismaType: 'String',
      warnings: ['Consider adding validation for URL format'],
    },
  };

  /**
   * Generate Prisma schema from configuration
   */
  async generateSchema(config: AppConfig, options: SchemaGenerationOptions = {}): Promise<SchemaGenerationResult> {
    const opts = { ...this.defaultOptions, ...options };
    const warnings: string[] = [];
    const errors: string[] = [];

    try {
      logger.info('Starting Prisma schema generation', { options: opts });

      // Validate configuration
      if (!config.database?.tables || config.database.tables.length === 0) {
        warnings.push('No tables found in configuration');
        return this.createResult(false, '', 0, warnings, errors, opts);
      }

      // Ensure output directory exists
      this.ensureDirectoryExists(opts.outputDir!);
      const schemaPath = join(opts.outputDir!, opts.schemaFileName!);

      // Backup existing schema if needed
      let backupPath: string | undefined;
      if (opts.backupExisting && existsSync(schemaPath)) {
        backupPath = await this.backupSchema(schemaPath);
        logger.info('Existing schema backed up', { backupPath });
      }

      // Generate schema content
      const schemaContent = this.generateSchemaContent(config, warnings);
      
      // Write schema file
      writeFileSync(schemaPath, schemaContent, 'utf-8');
      logger.info('Prisma schema generated', { schemaPath, tablesCount: config.database.tables.length });

      // Run migrations if requested
      let migrationRun = false;
      if (opts.runMigrations) {
        migrationRun = await this.runMigrations(schemaPath, warnings, errors);
      }

      return this.createResult(true, schemaPath, config.database.tables.length, warnings, errors, opts, migrationRun, backupPath);

    } catch (error) {
      const errorMsg = `Schema generation failed: ${error instanceof Error ? error.message : 'Unknown error'}`;
      logger.error(errorMsg, { error });
      errors.push(errorMsg);
      return this.createResult(false, '', 0, warnings, errors, opts);
    }
  }

  /**
   * Generate the actual schema content
   */
  private generateSchemaContent(config: AppConfig, warnings: string[]): string {
    const lines: string[] = [];

    // Add header
    lines.push('// Generated Prisma schema from configuration');
    lines.push(`// Generated at: ${new Date().toISOString()}`);
    lines.push('');

    // Add generator and datasource
    lines.push('generator client {');
    lines.push('  provider = "prisma-client-js"');
    lines.push('}');
    lines.push('');

    lines.push('datasource db {');
    lines.push(`  provider = "${config.database?.type || 'postgresql'}"`);
    lines.push('  url      = env("DATABASE_URL")');
    lines.push('}');
    lines.push('');

    // Generate models
    for (const table of config.database!.tables) {
      const modelLines = this.generateModel(table, warnings);
      lines.push(...modelLines);
      lines.push('');
    }

    return lines.join('\n');
  }

  /**
   * Generate a single model (table) definition
   */
  private generateModel(table: Table, warnings: string[]): string[] {
    const lines: string[] = [];
    
    // Model declaration
    lines.push(`model ${this.capitalizeFirstLetter(table.name)} {`);

    // Add fields
    for (const field of table.fields) {
      const fieldLines = this.generateField(field, table.name, warnings);
      lines.push(...fieldLines);
    }

    // Add relationships
    if (table.relationships && table.relationships.length > 0) {
      lines.push('');
      for (const relationship of table.relationships) {
        const relationshipLines = this.generateRelationship(relationship, table.name);
        lines.push(...relationshipLines);
      }
    }

    // Add @@map directive if table name is different
    if (table.name !== this.capitalizeFirstLetter(table.name)) {
      lines.push('');
      lines.push(`  @@map("${table.name}")`);
    }

    // Add @@index directives
    if (table.indexes && table.indexes.length > 0) {
      lines.push('');
      for (const index of table.indexes) {
        lines.push(`  @@index([${index}])`);
      }
    }

    // Add primary key if specified
    if (table.primaryKey) {
      lines.push('');
      lines.push(`  @@id([${table.primaryKey}])`);
    }

    lines.push('}');

    return lines;
  }

  /**
   * Generate field definition
   */
  private generateField(field: TableField, tableName: string, warnings: string[]): string[] {
    const lines: string[] = [];
    const mapping = this.getFieldMapping(field.type, tableName, field.name, warnings);

    // Field name and type
    let fieldDef = `  ${field.name} ${mapping.prismaType}`;

    // Add modifiers
    if (!field.nullable) {
      fieldDef += ' @db.Timestamptz(3)';
    }

    // Add default value
    if (field.default !== undefined) {
      const defaultStr = this.formatDefaultValue(field.default, mapping.prismaType);
      if (defaultStr) {
        fieldDef += ` @default(${defaultStr})`;
      }
    }

    // Add unique constraint
    if (field.unique) {
      fieldDef += ' @unique';
    }

    // Add index
    if (field.indexed) {
      fieldDef += ' @db.Index';
    }

    // Add ID field for primary keys
    if (field.name === 'id' && table.primaryKey === field.name) {
      fieldDef += ' @id @default(cuid())';
    }

    lines.push(fieldDef);

    return lines;
  }

  /**
   * Generate relationship definition
   */
  private generateRelationship(relationship: any, tableName: string): string[] {
    const lines: string[] = [];
    
    switch (relationship.type) {
      case 'hasOne':
        lines.push(`  ${relationship.target} ${relationship.target}?`);
        break;
      case 'hasMany':
        lines.push(`  ${relationship.target} ${relationship.target}[]`);
        break;
      case 'belongsTo':
        lines.push(`  ${relationship.target} ${relationship.target} @relation(fields: [${relationship.foreignKey}], references: [id])`);
        break;
      case 'manyToMany':
        lines.push(`  ${relationship.target} ${relationship.target}[]`);
        break;
      default:
        lines.push(`  // Unknown relationship type: ${relationship.type}`);
    }

    return lines;
  }

  /**
   * Get field mapping with fallback for unknown types
   */
  private getFieldMapping(configType: string, tableName: string, fieldName: string, warnings: string[]): FieldMapping {
    const mapping = this.typeMappings[configType.toLowerCase()];
    
    if (mapping) {
      return mapping;
    }

    // Fallback to String for unknown types
    warnings.push(`Unknown field type '${configType}' in table '${tableName}.${fieldName}', falling back to String`);
    return {
      configType,
      prismaType: 'String',
    };
  }

  /**
   * Format default value for Prisma schema
   */
  private formatDefaultValue(defaultValue: any, prismaType: string): string {
    if (defaultValue === null || defaultValue === undefined) {
      return '';
    }

    switch (prismaType) {
      case 'String':
        return `"${defaultValue}"`;
      case 'Int':
      case 'Float':
        return defaultValue.toString();
      case 'Boolean':
        return defaultValue ? 'true' : 'false';
      case 'DateTime':
        if (defaultValue === 'now()') {
          return 'now()';
        }
        return `"${defaultValue}"`;
      case 'Json':
        return JSON.stringify(defaultValue);
      default:
        return `"${defaultValue}"`;
    }
  }

  /**
   * Run Prisma migrations programmatically
   */
  async runMigrations(schemaPath: string, warnings: string[], errors: string[]): Promise<boolean> {
    try {
      logger.info('Running Prisma migrations', { schemaPath });

      // Generate Prisma client
      execSync('npx prisma generate', { stdio: 'pipe' });
      logger.info('Prisma client generated');

      // Push schema changes to database
      execSync('npx prisma db push --accept-data-loss', { stdio: 'pipe' });
      logger.info('Database schema pushed successfully');

      return true;
    } catch (error) {
      const errorMsg = `Migration failed: ${error instanceof Error ? error.message : 'Unknown error'}`;
      logger.error(errorMsg, { error });
      errors.push(errorMsg);
      warnings.push('Database migration failed, manual intervention may be required');
      return false;
    }
  }

  /**
   * Backup existing schema file
   */
  private async backupSchema(schemaPath: string): Promise<string> {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupDir = join(schemaPath, '..', 'backups');
    const backupPath = join(backupDir, `schema-${timestamp}.prisma`);

    this.ensureDirectoryExists(backupDir);
    
    const existingContent = readFileSync(schemaPath, 'utf-8');
    writeFileSync(backupPath, existingContent, 'utf-8');

    return backupPath;
  }

  /**
   * Ensure directory exists
   */
  private ensureDirectoryExists(dirPath: string): void {
    if (!existsSync(dirPath)) {
      mkdirSync(dirPath, { recursive: true });
    }
  }

  /**
   * Capitalize first letter of string
   */
  private capitalizeFirstLetter(str: string): string {
    return str.charAt(0).toUpperCase() + str.slice(1);
  }

  /**
   * Validate generated schema
   */
  async validateSchema(schemaPath: string): Promise<{ valid: boolean; errors: string[]; warnings: string[] }> {
    const errors: string[] = [];
    const warnings: string[] = [];

    try {
      // Try to parse the schema
      const content = readFileSync(schemaPath, 'utf-8');
      
      // Basic validation checks
      if (!content.includes('generator client {')) {
        errors.push('Missing generator client block');
      }
      
      if (!content.includes('datasource db {')) {
        errors.push('Missing datasource block');
      }

      // Try to generate Prisma client to validate syntax
      execSync('npx prisma generate', { stdio: 'pipe' });
      
      return { valid: errors.length === 0, errors, warnings };
    } catch (error) {
      errors.push(`Schema validation failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
      return { valid: false, errors, warnings };
    }
  }

  /**
   * Create result object
   */
  private createResult(
    success: boolean,
    schemaPath: string,
    tablesGenerated: number,
    warnings: string[],
    errors: string[],
    options: SchemaGenerationOptions,
    migrationRun?: boolean,
    backupPath?: string
  ): SchemaGenerationResult {
    return {
      success,
      schemaPath,
      tablesGenerated,
      warnings,
      errors,
      migrationRun,
      backupPath,
    };
  }

  /**
   * Get supported types
   */
  getSupportedTypes(): string[] {
    return Object.keys(this.typeMappings);
  }

  /**
   * Get type mapping information
   */
  getTypeMappings(): Record<string, FieldMapping> {
    return { ...this.typeMappings };
  }
}

export const prismaSchemaGenerator = new PrismaSchemaGenerator();
