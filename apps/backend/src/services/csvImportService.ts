import { PrismaClient } from '@prisma/client';
import { logger } from '@/lib/logger';
import { TableField } from '@config-app-generator/shared';

export interface FieldMapping {
  csvColumn: string;
  tableField: string;
  fieldType: string;
  required: boolean;
}

export interface ImportResult {
  success: boolean;
  totalRows: number;
  importedRows: number;
  failedRows: number;
  errors: string[];
  warnings: string[];
  duplicates: number;
}

export interface CsvRow {
  [key: string]: string;
}

export interface ImportOptions {
  tableName: string;
  fieldMappings: FieldMapping[];
  skipHeader: boolean;
  batchSize: number;
  onProgress?: (progress: number) => void;
  dryRun?: boolean;
}

export class CsvImportService {
  private prisma: PrismaClient;

  constructor() {
    this.prisma = new PrismaClient();
  }

  /**
   * Import CSV data into database
   */
  async importCsv(
    csvData: { headers: string[]; rows: string[][] },
    options: ImportOptions
  ): Promise<ImportResult> {
    const { tableName, fieldMappings, skipHeader, batchSize = 100, dryRun = false } = options;
    
    const result: ImportResult = {
      success: false,
      totalRows: csvData.rows.length,
      importedRows: 0,
      failedRows: 0,
      errors: [],
      warnings: [],
      duplicates: 0,
    };

    try {
      logger.info('Starting CSV import', { 
        tableName, 
        totalRows: csvData.rows.length,
        fieldMappings: fieldMappings.length,
        dryRun 
      });

      // Validate field mappings
      const mappingValidation = this.validateFieldMappings(fieldMappings, csvData.headers);
      if (!mappingValidation.valid) {
        result.errors.push(...mappingValidation.errors);
        return result;
      }

      // Process rows in batches
      const processedRows = this.processCsvRows(csvData.rows, fieldMappings);
      
      for (let i = 0; i < processedRows.length; i += batchSize) {
        const batch = processedRows.slice(i, i + batchSize);
        const batchResult = await this.processBatch(batch, tableName, dryRun);
        
        result.importedRows += batchResult.imported;
        result.failedRows += batchResult.failed;
        result.errors.push(...batchResult.errors);
        result.warnings.push(...batchResult.warnings);
        result.duplicates += batchResult.duplicates;

        // Report progress
        if (options.onProgress) {
          const progress = Math.min(((i + batch.length) / processedRows.length) * 100, 100);
          options.onProgress(Math.round(progress));
        }

        logger.info(`Batch ${Math.floor(i / batchSize) + 1} processed`, {
          batchSize: batch.length,
          importedRows: result.importedRows,
          failedRows: result.failedRows,
        });
      }

      result.success = result.errors.length === 0;
      
      logger.info('CSV import completed', {
        success: result.success,
        importedRows: result.importedRows,
        failedRows: result.failedRows,
        duplicates: result.duplicates,
      });

      return result;
    } catch (error) {
      logger.error('CSV import error', { error });
      result.errors.push(`Import failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
      return result;
    }
  }

  /**
   * Validate field mappings against CSV headers
   */
  private validateFieldMappings(mappings: FieldMapping[], csvHeaders: string[]): {
    valid: boolean;
    errors: string[];
  } {
    const errors: string[] = [];
    const csvHeaderSet = new Set(csvHeaders.map(h => h.toLowerCase().trim()));

    for (const mapping of mappings) {
      // Check if CSV column exists
      if (!csvHeaderSet.has(mapping.csvColumn.toLowerCase().trim())) {
        errors.push(`CSV column "${mapping.csvColumn}" not found in file`);
      }

      // Check if table field is valid
      if (!mapping.tableField || mapping.tableField.trim() === '') {
        errors.push(`Table field cannot be empty for mapping "${mapping.csvColumn}"`);
      }
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }

  /**
   * Process CSV rows into structured data
   */
  private processCsvRows(rows: string[][], mappings: FieldMapping[]): CsvRow[] {
    const processedRows: CsvRow[] = [];

    rows.forEach((row, index) => {
      const processedRow: CsvRow = {};

      mappings.forEach(mapping => {
        const csvColumnIndex = this.findCsvColumnIndex(mapping.csvColumn, row);
        
        if (csvColumnIndex !== -1) {
          let value = row[csvColumnIndex];
          
          // Clean and validate value based on field type
          value = this.cleanFieldValue(value, mapping.fieldType, mapping.required);
          
          processedRow[mapping.tableField] = value;
        } else if (mapping.required) {
          processedRow[mapping.tableField] = null;
        }
      });

      processedRows.push(processedRow);
    });

    return processedRows;
  }

  /**
   * Find the index of a CSV column (case-insensitive)
   */
  private findCsvColumnIndex(csvColumn: string, row: string[]): number {
    const targetColumn = csvColumn.toLowerCase().trim();
    
    return row.findIndex(col => 
      col.toLowerCase().trim() === targetColumn
    );
  }

  /**
   * Clean and validate field value
   */
  private cleanFieldValue(value: string, fieldType: string, required: boolean): string {
    // Trim whitespace
    let cleanedValue = value.trim();

    // Handle empty values
    if (cleanedValue === '' || cleanedValue === 'NULL' || cleanedValue === 'null') {
      return required ? '' : null as any;
    }

    // Clean based on field type
    switch (fieldType.toLowerCase()) {
      case 'boolean':
        const lowerValue = cleanedValue.toLowerCase();
        if (['true', '1', 'yes', 'y'].includes(lowerValue)) {
          return 'true';
        } else if (['false', '0', 'no', 'n'].includes(lowerValue)) {
          return 'false';
        }
        return cleanedValue;

      case 'number':
      case 'integer':
        // Remove commas and other formatting
        const numericValue = cleanedValue.replace(/[,]/g, '');
        // Check if it's a valid number
        if (!isNaN(Number(numericValue))) {
          return numericValue;
        }
        return cleanedValue;

      case 'date':
      case 'datetime':
        // Try to parse common date formats
        const dateValue = new Date(cleanedValue);
        if (!isNaN(dateValue.getTime())) {
          return dateValue.toISOString();
        }
        return cleanedValue;

      case 'email':
        // Basic email validation
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(cleanedValue)) {
          // Return as-is but it will be validated at the database level
          return cleanedValue;
        }
        return cleanedValue.toLowerCase();

      case 'uuid':
        // Basic UUID format validation
        const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
        if (!uuidRegex.test(cleanedValue)) {
          // Generate UUID if invalid
          return 'generate-uuid';
        }
        return cleanedValue;

      default:
        return cleanedValue;
    }
  }

  /**
   * Process a batch of rows
   */
  private async processBatch(
    rows: CsvRow[],
    tableName: string,
    dryRun: boolean
  ): Promise<{
    imported: number;
    failed: number;
    errors: string[];
    warnings: string[];
    duplicates: number;
  }> {
    const result = {
      imported: 0,
      failed: 0,
      errors: [] as string[],
      warnings: [] as string[],
      duplicates: 0,
    };

    if (dryRun) {
      // In dry run mode, just validate the data
      for (const [index, row] of rows.entries()) {
        const validation = await this.validateRow(row, tableName);
        if (validation.valid) {
          result.imported++;
        } else {
          result.failed++;
          result.errors.push(`Row ${index + 1}: ${validation.errors.join(', ')}`);
        }
      }
      return result;
    }

    // Process actual data insertion
    for (const [index, row] of rows.entries()) {
      try {
        // Validate row data
        const validation = await this.validateRow(row, tableName);
        if (!validation.valid) {
          result.failed++;
          result.errors.push(`Row ${index + 1}: ${validation.errors.join(', ')}`);
          continue;
        }

        // Check for duplicates (if table has unique constraints)
        const duplicateCheck = await this.checkForDuplicate(row, tableName);
        if (duplicateCheck.isDuplicate) {
          result.duplicates++;
          result.warnings.push(`Row ${index + 1}: Duplicate record found`);
          continue;
        }

        // Insert data
        await this.prisma[tableName].create({
          data: row,
        });

        result.imported++;
      } catch (error) {
        result.failed++;
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        result.errors.push(`Row ${index + 1}: ${errorMessage}`);
        logger.warn('Row import failed', { 
          rowIndex: index + 1, 
          error: errorMessage,
          tableName,
        });
      }
    }

    return result;
  }

  /**
   * Validate a row against table schema
   */
  private async validateRow(row: CsvRow, tableName: string): Promise<{
    valid: boolean;
    errors: string[];
  }> {
    const errors: string[] = [];

    try {
      // Try to create the record to validate
      // This will fail if required fields are missing or data types are invalid
      await this.prisma[tableName].create({
        data: row,
      });
      
      // If successful, delete the test record
      // Note: This is a simplified validation. In production, you might want
      // to use Prisma's validation without actually creating records
      await this.prisma[tableName].deleteMany({
        where: row,
      });
    } catch (error) {
      if (error instanceof Error) {
        errors.push(error.message);
      }
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }

  /**
   * Check for duplicate records
   */
  private async checkForDuplicate(row: CsvRow, tableName: string): Promise<{
    isDuplicate: boolean;
    existingRecord?: any;
  }> {
    try {
      // Try to find an existing record with the same data
      // This is a simplified check - in production, you'd want to check
      // specific unique fields based on the table schema
      const existingRecord = await this.prisma[tableName].findFirst({
        where: {
          // Check for common unique fields
          ...(row.email && { email: row.email }),
          ...(row.id && { id: row.id }),
        },
      });

      return {
        isDuplicate: !!existingRecord,
        existingRecord,
      };
    } catch (error) {
      // If we can't check for duplicates, assume it's not a duplicate
      return { isDuplicate: false };
    }
  }

  /**
   * Get table schema for field mapping
   */
  async getTableSchema(tableName: string): Promise<{
    fields: Array<{
      name: string;
      type: string;
      required: boolean;
      nullable: boolean;
      unique: boolean;
    }>;
  }> {
    try {
      // This is a simplified approach. In production, you'd want to
      // get the actual Prisma schema or table information
      const model = this.prisma[tableName as keyof PrismaClient] as any;
      
      // For now, return a basic schema. You might want to use
      // Prisma's introspection or your own schema definitions
      return {
        fields: [
          { name: 'id', type: 'string', required: true, nullable: false, unique: true },
          { name: 'createdAt', type: 'datetime', required: true, nullable: false, unique: false },
          { name: 'updatedAt', type: 'datetime', required: true, nullable: false, unique: false },
        ],
      };
    } catch (error) {
      logger.error('Failed to get table schema', { error, tableName });
      return { fields: [] };
    }
  }

  /**
   * Generate suggested field mappings
   */
  async suggestFieldMappings(
    csvHeaders: string[],
    tableName: string
  ): Promise<FieldMapping[]> {
    const schema = await this.getTableSchema(tableName);
    const mappings: FieldMapping[] = [];

    // Try to match CSV headers with table fields
    csvHeaders.forEach(csvHeader => {
      const normalizedCsvHeader = csvHeader.toLowerCase().trim();
      
      // Look for exact matches
      const exactMatch = schema.fields.find(field => 
        field.name.toLowerCase() === normalizedCsvHeader
      );
      
      if (exactMatch) {
        mappings.push({
          csvColumn: csvHeader,
          tableField: exactMatch.name,
          fieldType: exactMatch.type,
          required: exactMatch.required,
        });
        return;
      }

      // Look for partial matches
      const partialMatch = schema.fields.find(field => 
        normalizedCsvHeader.includes(field.name.toLowerCase()) ||
        field.name.toLowerCase().includes(normalizedCsvHeader)
      );
      
      if (partialMatch) {
        mappings.push({
          csvColumn: csvHeader,
          tableField: partialMatch.name,
          fieldType: partialMatch.type,
          required: partialMatch.required,
        });
        return;
      }

      // Add unmapped column (user will need to map it manually)
      mappings.push({
        csvColumn: csvHeader,
        tableField: '', // Empty to indicate unmapped
        fieldType: 'string',
        required: false,
      });
    });

    return mappings;
  }
}

export const csvImportService = new CsvImportService();
