import { Request, Response, NextFunction } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { logger } from '@/lib/logger';

export interface CsvUploadRequest extends Request {
  file?: Express.Multer.File;
  csvData?: {
    headers: string[];
    rows: string[][];
    totalRows: number;
  };
}

export class CsvUploadMiddleware {
  private static readonly MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB
  private static readonly ALLOWED_MIME_TYPES = [
    'text/csv',
    'text/plain',
    'application/csv',
    'application/vnd.ms-excel',
  ];

  /**
   * Configure multer for CSV file uploads
   */
  static getMulterConfig() {
    const storage = multer.diskStorage({
      destination: (req, file, cb) => {
        const uploadDir = path.join(process.cwd(), 'uploads', 'csv');
        
        // Ensure upload directory exists
        if (!fs.existsSync(uploadDir)) {
          fs.mkdirSync(uploadDir, { recursive: true });
        }
        
        cb(null, uploadDir);
      },
      filename: (req, file, cb) => {
        // Generate unique filename
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, `csv-${uniqueSuffix}${path.extname(file.originalname)}`);
      },
    });

    const fileFilter = (req: Request, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
      // Check file extension
      const ext = path.extname(file.originalname).toLowerCase();
      const allowedExtensions = ['.csv', '.txt'];
      
      if (!allowedExtensions.includes(ext)) {
        return cb(new Error('Only CSV and TXT files are allowed'));
      }

      // Check MIME type
      if (!this.ALLOWED_MIME_TYPES.includes(file.mimetype)) {
        return cb(new Error('Invalid file type. Only CSV files are allowed.'));
      }

      cb(null, true);
    };

    return multer({
      storage,
      fileFilter,
      limits: {
        fileSize: this.MAX_FILE_SIZE,
        files: 1,
      },
    });
  }

  /**
   * Upload middleware
   */
  static upload() {
    return this.getMulterConfig().single('csvFile');
  }

  /**
   * Parse CSV file and add data to request
   */
  static async parseCsv(req: CsvUploadRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.file) {
        res.status(400).json({
          success: false,
          error: {
            code: 'NO_FILE',
            message: 'No CSV file uploaded',
          },
          meta: {
            timestamp: new Date().toISOString(),
          },
        });
        return;
      }

      const filePath = req.file.path;
      const fileContent = fs.readFileSync(filePath, 'utf-8');
      
      // Parse CSV content
      const csvData = this.parseCsvContent(fileContent);
      
      // Add parsed data to request
      req.csvData = csvData;
      
      logger.info('CSV file parsed successfully', {
        filename: req.file.filename,
        size: req.file.size,
        rows: csvData.totalRows,
        columns: csvData.headers.length,
      });
      
      next();
    } catch (error) {
      logger.error('CSV parsing error', { error });
      
      // Clean up uploaded file on error
      if (req.file && fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }
      
      res.status(400).json({
        success: false,
        error: {
          code: 'CSV_PARSE_ERROR',
          message: error instanceof Error ? error.message : 'Failed to parse CSV file',
        },
        meta: {
          timestamp: new Date().toISOString(),
        },
      });
    }
  }

  /**
   * Parse CSV content into structured data
   */
  private static parseCsvContent(content: string): {
    headers: string[];
    rows: string[][];
    totalRows: number;
  } {
    const lines = content.split('\n').filter(line => line.trim() !== '');
    
    if (lines.length === 0) {
      throw new Error('CSV file is empty');
    }

    // Parse headers (first line)
    const headers = this.parseCsvLine(lines[0]);
    
    // Parse data rows
    const rows = lines.slice(1).map(line => this.parseCsvLine(line));
    
    return {
      headers,
      rows,
      totalRows: rows.length,
    };
  }

  /**
   * Parse a single CSV line handling quoted fields
   */
  private static parseCsvLine(line: string): string[] {
    const result: string[] = [];
    let current = '';
    let inQuotes = false;
    let i = 0;

    while (i < line.length) {
      const char = line[i];
      
      if (char === '"') {
        if (inQuotes && i + 1 < line.length && line[i + 1] === '"') {
          // Escaped quote
          current += '"';
          i += 2;
        } else {
          // Toggle quotes
          inQuotes = !inQuotes;
          i++;
        }
      } else if (char === ',' && !inQuotes) {
        // Field separator
        result.push(current.trim());
        current = '';
        i++;
      } else {
        current += char;
        i++;
      }
    }
    
    // Add last field
    result.push(current.trim());
    
    return result;
  }

  /**
   * Validate CSV structure
   */
  static validateCsvStructure(csvData: {
    headers: string[];
    rows: string[][];
    totalRows: number;
  }): { valid: boolean; errors: string[] } {
    const errors: string[] = [];
    
    // Check if headers exist
    if (csvData.headers.length === 0) {
      errors.push('CSV file has no headers');
    }
    
    // Check if all rows have the same number of columns
    const expectedColumns = csvData.headers.length;
    csvData.rows.forEach((row, index) => {
      if (row.length !== expectedColumns) {
        errors.push(`Row ${index + 2} has ${row.length} columns, expected ${expectedColumns}`);
      }
    });
    
    // Check for empty file
    if (csvData.totalRows === 0) {
      errors.push('CSV file has no data rows');
    }
    
    return {
      valid: errors.length === 0,
      errors,
    };
  }

  /**
   * Clean up uploaded file
   */
  static cleanupFile(filePath: string): void {
    try {
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
        logger.info('CSV file cleaned up', { filePath });
      }
    } catch (error) {
      logger.error('Failed to cleanup CSV file', { error, filePath });
    }
  }

  /**
   * Get file statistics
   */
  static getFileStats(filePath: string): {
    size: number;
    lines: number;
    encoding: string;
  } | null {
    try {
      if (!fs.existsSync(filePath)) {
        return null;
      }

      const stats = fs.statSync(filePath);
      const content = fs.readFileSync(filePath, 'utf-8');
      const lines = content.split('\n').length;

      return {
        size: stats.size,
        lines,
        encoding: 'utf-8',
      };
    } catch (error) {
      logger.error('Failed to get file stats', { error, filePath });
      return null;
    }
  }
}

// Export middleware functions
export const uploadCsv = CsvUploadMiddleware.upload();
export const parseCsv = CsvUploadMiddleware.parseCsv.bind(CsvUploadMiddleware);
export const validateCsvStructure = CsvUploadMiddleware.validateCsvStructure.bind(CsvUploadMiddleware);
export const cleanupCsvFile = CsvUploadMiddleware.cleanupFile.bind(CsvUploadMiddleware);
