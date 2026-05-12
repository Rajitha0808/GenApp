import { describe, test, expect, beforeAll, afterAll, vi } from 'vitest';
import { PrismaSchemaGenerator } from '@/services/prismaSchemaGenerator';
import { AppConfig } from '@config-app-generator/shared';
import { writeFileSync, mkdirSync, existsSync } from 'fs';
import { join } from 'path';

// Mock file system operations
const mockFs = {
  writeFileSync: vi.fn(),
  readFileSync: vi.fn(),
  existsSync: vi.fn(),
  mkdirSync: vi.fn(),
};

// Mock child process
const mockExecSync = vi.fn();

// Mock modules
vi.mock('fs', () => mockFs);
vi.mock('child_process', () => ({ execSync: mockExecSync }));

describe('PrismaSchemaGenerator', () => {
  let generator: PrismaSchemaGenerator;
  let testConfig: AppConfig;
  let testOutputDir: string;

  beforeAll(() => {
    generator = new PrismaSchemaGenerator();
    testOutputDir = './test-prisma';
    
    testConfig = {
      appName: 'Test App',
      version: '1.0.0',
      database: {
        type: 'postgresql',
        connection: {
          host: 'localhost',
          port: 5432,
          database: 'test_db',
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
                indexed: false,
                default: 'cuid()',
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
                unique: false,
                indexed: false,
              },
              {
                name: 'age',
                type: 'number',
                required: false,
                nullable: true,
                unique: false,
                indexed: false,
              },
              {
                name: 'active',
                type: 'boolean',
                required: false,
                nullable: true,
                unique: false,
                indexed: false,
                default: true,
              },
              {
                name: 'createdAt',
                type: 'date',
                required: true,
                nullable: false,
                unique: false,
                indexed: false,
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
                indexed: false,
              },
              {
                name: 'title',
                type: 'string',
                required: true,
                nullable: false,
                unique: false,
                indexed: false,
              },
              {
                name: 'content',
                type: 'text',
                required: false,
                nullable: true,
                unique: false,
                indexed: false,
              },
              {
                name: 'userId',
                type: 'uuid',
                required: true,
                nullable: false,
                unique: false,
                indexed: false,
              },
              {
                name: 'metadata',
                type: 'json',
                required: false,
                nullable: true,
                unique: false,
                indexed: false,
              },
            ],
            primaryKey: 'id',
            relationships: [
              {
                type: 'belongsTo',
                target: 'users',
                foreignKey: 'userId',
              },
            ],
          },
        ],
      },
    };

    // Setup default mocks
    mockFs.existsSync.mockReturnValue(false);
    mockFs.mkdirSync.mockImplementation(() => {});
    mockFs.writeFileSync.mockImplementation(() => {});
    mockFs.readFileSync.mockReturnValue('mock schema content');
    mockExecSync.mockImplementation(() => Buffer.from('success'));
  });

  describe('Schema Generation', () => {
    test('should generate schema from valid configuration', async () => {
      const options = {
        outputDir: testOutputDir,
        runMigrations: false,
      };

      const result = await generator.generateSchema(testConfig, options);

      expect(result.success).toBe(true);
      expect(result.tablesGenerated).toBe(2);
      expect(result.schemaPath).toContain(testOutputDir);
      expect(result.errors).toHaveLength(0);
      expect(mockFs.writeFileSync).toHaveBeenCalled();
    });

    test('should handle empty configuration gracefully', async () => {
      const emptyConfig = { appName: 'Empty App' };
      
      const result = await generator.generateSchema(emptyConfig);

      expect(result.success).toBe(false);
      expect(result.tablesGenerated).toBe(0);
      expect(result.warnings).toContain('No tables found in configuration');
    });

    test('should backup existing schema when requested', async () => {
      mockFs.existsSync.mockReturnValue(true);
      mockFs.readFileSync.mockReturnValue('existing schema content');

      const options = {
        outputDir: testOutputDir,
        backupExisting: true,
      };

      const result = await generator.generateSchema(testConfig, options);

      expect(result.success).toBe(true);
      expect(result.backupPath).toBeDefined();
      expect(mockFs.readFileSync).toHaveBeenCalled();
    });

    test('should run migrations when requested', async () => {
      const options = {
        outputDir: testOutputDir,
        runMigrations: true,
      };

      const result = await generator.generateSchema(testConfig, options);

      expect(result.success).toBe(true);
      expect(result.migrationRun).toBe(true);
      expect(mockExecSync).toHaveBeenCalledWith('npx prisma generate', expect.any(Object));
      expect(mockExecSync).toHaveBeenCalledWith('npx prisma db push --accept-data-loss', expect.any(Object));
    });

    test('should handle migration failures gracefully', async () => {
      mockExecSync.mockImplementation(() => {
        throw new Error('Migration failed');
      });

      const options = {
        outputDir: testOutputDir,
        runMigrations: true,
      };

      const result = await generator.generateSchema(testConfig, options);

      expect(result.success).toBe(true); // Schema generation succeeds, migration fails
      expect(result.migrationRun).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
    });
  });

  describe('Type Mapping', () => {
    test('should map known types correctly', () => {
      const supportedTypes = generator.getSupportedTypes();
      const typeMappings = generator.getTypeMappings();

      expect(supportedTypes).toContain('string');
      expect(supportedTypes).toContain('number');
      expect(supportedTypes).toContain('boolean');
      expect(supportedTypes).toContain('date');
      expect(supportedTypes).toContain('json');
      expect(supportedTypes).toContain('uuid');

      expect(typeMappings.string.prismaType).toBe('String');
      expect(typeMappings.number.prismaType).toBe('Float');
      expect(typeMappings.boolean.prismaType).toBe('Boolean');
      expect(typeMappings.date.prismaType).toBe('DateTime');
      expect(typeMappings.json.prismaType).toBe('Json');
      expect(typeMappings.uuid.prismaType).toBe('String');
    });

    test('should provide warnings for special types', () => {
      const typeMappings = generator.getTypeMappings();

      expect(typeMappings.uuid.warnings).toContain('Consider using @db.Uuid for native UUID support');
      expect(typeMappings.email.warnings).toContain('Consider adding validation for email format');
      expect(typeMappings.url.warnings).toContain('Consider adding validation for URL format');
    });
  });

  describe('Schema Content Generation', () => {
    test('should generate valid Prisma schema structure', async () => {
      const options = { outputDir: testOutputDir };
      
      await generator.generateSchema(testConfig, options);

      const writeCall = mockFs.writeFileSync.mock.calls[0];
      const schemaContent = writeCall[1] as string;

      // Check for required Prisma schema elements
      expect(schemaContent).toContain('generator client {');
      expect(schemaContent).toContain('provider = "prisma-client-js"');
      expect(schemaContent).toContain('datasource db {');
      expect(schemaContent).toContain('provider = "postgresql"');
      expect(schemaContent).toContain('url      = env("DATABASE_URL")');

      // Check for models
      expect(schemaContent).toContain('model User {');
      expect(schemaContent).toContain('model Post {');

      // Check for fields
      expect(schemaContent).toContain('id String');
      expect(schemaContent).toContain('email String');
      expect(schemaContent).toContain('name String');
      expect(schemaContent).toContain('age Float');
      expect(schemaContent).toContain('active Boolean');
      expect(schemaContent).toContain('createdAt DateTime');

      // Check for constraints
      expect(schemaContent).toContain('@unique');
      expect(schemaContent).toContain('@default');
      expect(schemaContent).toContain('@db.Index');
    });

    test('should handle relationships correctly', async () => {
      const options = { outputDir: testOutputDir };
      
      await generator.generateSchema(testConfig, options);

      const writeCall = mockFs.writeFileSync.mock.calls[0];
      const schemaContent = writeCall[1] as string;

      // Check for relationship definitions
      expect(schemaContent).toContain('@relation');
      expect(schemaContent).toContain('fields: [userId]');
      expect(schemaContent).toContain('references: [id]');
    });

    test('should handle table and field mappings', async () => {
      const options = { outputDir: testOutputDir };
      
      await generator.generateSchema(testConfig, options);

      const writeCall = mockFs.writeFileSync.mock.calls[0];
      const schemaContent = writeCall[1] as string;

      // Check for table name mapping (users -> User)
      expect(schemaContent).toContain('model User {');
      expect(schemaContent).toContain('@@map("users")');

      // Check for field mappings
      expect(schemaContent).toContain('age Float'); // number -> Float
      expect(schemaContent).toContain('content String'); // text -> String
    });
  });

  describe('Error Handling', () => {
    test('should handle file system errors', async () => {
      mockFs.writeFileSync.mockImplementation(() => {
        throw new Error('File write error');
      });

      const result = await generator.generateSchema(testConfig);

      expect(result.success).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
      expect(result.errors[0]).toContain('Schema generation failed');
    });

    test('should handle unknown field types', async () => {
      const configWithUnknownTypes = {
        ...testConfig,
        database: {
          ...testConfig.database!,
          tables: [
            {
              name: 'test_table',
              fields: [
                {
                  name: 'id',
                  type: 'uuid',
                  required: true,
                  nullable: false,
                  unique: true,
                  indexed: false,
                },
                {
                  name: 'unknown_field',
                  type: 'unknown_type' as any,
                  required: false,
                  nullable: true,
                  unique: false,
                  indexed: false,
                },
              ],
            },
          ],
        },
      };

      const result = await generator.generateSchema(configWithUnknownTypes);

      expect(result.success).toBe(true);
      expect(result.warnings.some(w => w.includes('Unknown field type'))).toBe(true);
      expect(result.warnings.some(w => w.includes('falling back to String'))).toBe(true);
    });
  });

  describe('Schema Validation', () => {
    test('should validate generated schema', async () => {
      const schemaPath = join(testOutputDir, 'schema.prisma');
      
      mockFs.existsSync.mockReturnValue(true);
      mockFs.readFileSync.mockReturnValue(`
        generator client {
          provider = "prisma-client-js"
        }
        
        datasource db {
          provider = "postgresql"
          url = env("DATABASE_URL")
        }
        
        model User {
          id String @id @default(cuid())
        }
      `);

      const result = await generator.validateSchema(schemaPath);

      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
      expect(mockExecSync).toHaveBeenCalledWith('npx prisma generate', expect.any(Object));
    });

    test('should detect invalid schema', async () => {
      const schemaPath = join(testOutputDir, 'schema.prisma');
      
      mockFs.existsSync.mockReturnValue(true);
      mockFs.readFileSync.mockReturnValue('invalid schema content');

      const result = await generator.validateSchema(schemaPath);

      expect(result.valid).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
    });

    test('should handle validation errors', async () => {
      const schemaPath = join(testOutputDir, 'schema.prisma');
      
      mockFs.existsSync.mockReturnValue(true);
      mockFs.readFileSync.mockReturnValue('valid schema');
      mockExecSync.mockImplementation(() => {
        throw new Error('Validation failed');
      });

      const result = await generator.validateSchema(schemaPath);

      expect(result.valid).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
    });
  });

  describe('Complex Scenarios', () => {
    test('should handle tables with all field types', async () => {
      const configWithAllTypes = {
        ...testConfig,
        database: {
          ...testConfig.database!,
          tables: [
            {
              name: 'all_types',
              fields: [
                { name: 'id', type: 'uuid', required: true, nullable: false, unique: true, indexed: false },
                { name: 'string_field', type: 'string', required: false, nullable: true, unique: false, indexed: false },
                { name: 'text_field', type: 'text', required: false, nullable: true, unique: false, indexed: false },
                { name: 'number_field', type: 'number', required: false, nullable: true, unique: false, indexed: false },
                { name: 'boolean_field', type: 'boolean', required: false, nullable: true, unique: false, indexed: false },
                { name: 'date_field', type: 'date', required: false, nullable: true, unique: false, indexed: false },
                { name: 'json_field', type: 'json', required: false, nullable: true, unique: false, indexed: false },
                { name: 'email_field', type: 'email', required: false, nullable: true, unique: false, indexed: false },
                { name: 'url_field', type: 'url', required: false, nullable: true, unique: false, indexed: false },
              ],
            },
          ],
        },
      };

      const result = await generator.generateSchema(configWithAllTypes);

      expect(result.success).toBe(true);
      expect(result.warnings.some(w => w.includes('email'))).toBe(true);
      expect(result.warnings.some(w => w.includes('url'))).toBe(true);
    });

    test('should handle tables with complex relationships', async () => {
      const configWithComplexRelations = {
        ...testConfig,
        database: {
          ...testConfig.database!,
          tables: [
            {
              name: 'users',
              fields: [
                { name: 'id', type: 'uuid', required: true, nullable: false, unique: true, indexed: false },
                { name: 'email', type: 'string', required: true, nullable: false, unique: true, indexed: true },
              ],
              relationships: [
                { type: 'hasMany', target: 'posts', foreignKey: 'userId' },
                { type: 'hasOne', target: 'profile', foreignKey: 'userId' },
              ],
            },
            {
              name: 'posts',
              fields: [
                { name: 'id', type: 'uuid', required: true, nullable: false, unique: true, indexed: false },
                { name: 'title', type: 'string', required: true, nullable: false, unique: false, indexed: false },
                { name: 'userId', type: 'uuid', required: true, nullable: false, unique: false, indexed: false },
              ],
              relationships: [
                { type: 'belongsTo', target: 'users', foreignKey: 'userId' },
              ],
            },
            {
              name: 'profile',
              fields: [
                { name: 'id', type: 'uuid', required: true, nullable: false, unique: true, indexed: false },
                { name: 'userId', type: 'uuid', required: true, nullable: false, unique: false, indexed: false },
              ],
              relationships: [
                { type: 'belongsTo', target: 'users', foreignKey: 'userId' },
              ],
            },
          ],
        },
      };

      const result = await generator.generateSchema(configWithComplexRelations);

      expect(result.success).toBe(true);
      expect(result.tablesGenerated).toBe(3);
    });
  });

  describe('Default Values', () => {
    test('should format default values correctly', async () => {
      const configWithDefaults = {
        ...testConfig,
        database: {
          ...testConfig.database!,
          tables: [
            {
              name: 'test_defaults',
              fields: [
                { name: 'id', type: 'uuid', required: true, nullable: false, unique: true, indexed: false },
                { name: 'string_default', type: 'string', required: false, nullable: true, unique: false, indexed: false, default: 'default_value' },
                { name: 'number_default', type: 'number', required: false, nullable: true, unique: false, indexed: false, default: 42 },
                { name: 'boolean_default', type: 'boolean', required: false, nullable: true, unique: false, indexed: false, default: true },
                { name: 'date_default', type: 'date', required: false, nullable: true, unique: false, indexed: false, default: 'now()' },
                { name: 'json_default', type: 'json', required: false, nullable: true, unique: false, indexed: false, default: { key: 'value' } },
              ],
            },
          ],
        },
      };

      const options = { outputDir: testOutputDir };
      
      await generator.generateSchema(configWithDefaults, options);

      const writeCall = mockFs.writeFileSync.mock.calls[0];
      const schemaContent = writeCall[1] as string;

      // Check for properly formatted defaults
      expect(schemaContent).toContain('@default("default_value")');
      expect(schemaContent).toContain('@default(42)');
      expect(schemaContent).toContain('@default(true)');
      expect(schemaContent).toContain('@default(now())');
      expect(schemaContent).toContain('@default({"key":"value"})');
    });
  });
});
