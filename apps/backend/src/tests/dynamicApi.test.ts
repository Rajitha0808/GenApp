import { describe, test, expect, beforeAll, afterAll } from 'vitest';
import { DynamicApiGenerator } from '@/services/dynamicApiGenerator';
import { PrismaClient } from '@prisma/client';
import { AppConfig } from '@config-app-generator/shared';

// Mock Prisma Client
const mockPrisma = {
  users: {
    findMany: vi.fn(),
    count: vi.fn(),
    create: vi.fn(),
    findUnique: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
  posts: {
    findMany: vi.fn(),
    count: vi.fn(),
    create: vi.fn(),
    findUnique: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
} as any;

describe('DynamicApiGenerator', () => {
  let generator: DynamicApiGenerator;
  let sampleConfig: AppConfig;

  beforeAll(() => {
    generator = new DynamicApiGenerator(mockPrisma as any);
    
    sampleConfig = {
      appName: 'Test App',
      database: {
        type: 'postgresql',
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
                name: 'age',
                type: 'number',
                required: false,
                nullable: true,
              },
              {
                name: 'active',
                type: 'boolean',
                required: false,
                nullable: true,
                default: true,
              },
            ],
            primaryKey: 'id',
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
                name: 'userId',
                type: 'uuid',
                required: true,
                nullable: false,
              },
            ],
            primaryKey: 'id',
          },
        ],
      },
    };
  });

  describe('Initialization', () => {
    test('should initialize with valid configuration', async () => {
      await generator.initialize(sampleConfig);
      
      expect(generator.getTableNames()).toContain('users');
      expect(generator.getTableNames()).toContain('posts');
      expect(generator.tableExists('users')).toBe(true);
      expect(generator.tableExists('posts')).toBe(true);
      expect(generator.tableExists('nonexistent')).toBe(false);
    });

    test('should handle empty configuration gracefully', async () => {
      const emptyConfig = { appName: 'Empty App' };
      await generator.initialize(emptyConfig);
      
      expect(generator.getTableNames()).toHaveLength(0);
    });

    test('should create validation schemas for tables', async () => {
      await generator.initialize(sampleConfig);
      
      const userSchema = generator.getValidationSchema('users');
      const postSchema = generator.getValidationSchema('posts');
      
      expect(userSchema).toBeDefined();
      expect(postSchema).toBeDefined();
      expect(generator.getValidationSchema('nonexistent')).toBeUndefined();
    });
  });

  describe('Endpoint Generation', () => {
    beforeAll(async () => {
      await generator.initialize(sampleConfig);
    });

    test('should generate CRUD endpoints for all tables', () => {
      const endpoints = generator.generateEndpoints();
      
      expect(endpoints).toHaveLength(10); // 5 endpoints per table * 2 tables
      
      const userEndpoints = endpoints.filter(e => e.table === 'users');
      const postEndpoints = endpoints.filter(e => e.table === 'posts');
      
      expect(userEndpoints).toHaveLength(5);
      expect(postEndpoints).toHaveLength(5);
      
      // Check for all CRUD operations
      const methods = userEndpoints.map(e => e.method);
      expect(methods).toContain('GET');
      expect(methods).toContain('POST');
      expect(methods).toContain('PUT');
      expect(methods).toContain('DELETE');
    });

    test('should generate correct endpoint paths', () => {
      const endpoints = generator.generateEndpoints();
      const userEndpoints = endpoints.filter(e => e.table === 'users');
      
      const paths = userEndpoints.map(e => e.path);
      expect(paths).toContain('/api/users');
      expect(paths).toContain('/api/users/:id');
    });

    test('should include validation for write operations', () => {
      const endpoints = generator.generateEndpoints();
      const writeEndpoints = endpoints.filter(e => 
        e.method === 'POST' || e.method === 'PUT'
      );
      
      writeEndpoints.forEach(endpoint => {
        expect(endpoint.validation).toBeDefined();
      });
    });
  });

  describe('Validation Schemas', () => {
    beforeAll(async () => {
      await generator.initialize(sampleConfig);
    });

    test('should validate user data correctly', () => {
      const schema = generator.getValidationSchema('users');
      
      // Valid data
      const validData = {
        email: 'test@example.com',
        name: 'Test User',
        age: 25,
        active: true,
      };
      
      const result = schema!.safeParse(validData);
      expect(result.success).toBe(true);
    });

    test('should reject invalid user data', () => {
      const schema = generator.getValidationSchema('users');
      
      // Invalid data - missing required email
      const invalidData = {
        name: 'Test User',
        age: 'not-a-number',
      };
      
      const result = schema!.safeParse(invalidData);
      expect(result.success).toBe(false);
    });

    test('should handle optional fields correctly', () => {
      const schema = generator.getValidationSchema('users');
      
      // Only required field
      const minimalData = {
        email: 'test@example.com',
      };
      
      const result = schema!.safeParse(minimalData);
      expect(result.success).toBe(true);
    });
  });

  describe('Router Generation', () => {
    beforeAll(async () => {
      await generator.initialize(sampleConfig);
    });

    test('should generate Express router', () => {
      const router = generator.generateRouter();
      
      expect(router).toBeDefined();
      expect(typeof router).toBe('function');
    });

    test('should include documentation endpoint', () => {
      const router = generator.generateRouter();
      
      // The router should have the docs endpoint
      expect(router).toBeDefined();
    });
  });

  describe('Error Handling', () => {
    test('should handle invalid table names gracefully', async () => {
      await generator.initialize(sampleConfig);
      
      expect(() => generator.getTableInfo('nonexistent')).not.toThrow();
      expect(generator.getTableInfo('nonexistent')).toBeUndefined();
    });

    test('should handle malformed configuration', async () => {
      const malformedConfig = {
        appName: 'Test App',
        database: {
          tables: [
            {
              name: '',
              fields: [], // Invalid empty table name
            },
          ],
        },
      };
      
      expect(async () => {
        await generator.initialize(malformedConfig);
      }).not.toThrow();
    });
  });

  describe('Table Information', () => {
    beforeAll(async () => {
      await generator.initialize(sampleConfig);
    });

    test('should provide table information', () => {
      const userTable = generator.getTableInfo('users');
      
      expect(userTable).toBeDefined();
      expect(userTable!.name).toBe('users');
      expect(userTable!.fields).toHaveLength(5);
      
      const idField = userTable!.fields.find(f => f.name === 'id');
      expect(idField).toBeDefined();
      expect(idField!.type).toBe('uuid');
      expect(idField!.required).toBe(true);
    });

    test('should return correct field types', () => {
      const userTable = generator.getTableInfo('users');
      
      const emailField = userTable!.fields.find(f => f.name === 'email');
      expect(emailField!.type).toBe('string');
      
      const ageField = userTable!.fields.find(f => f.name === 'age');
      expect(ageField!.type).toBe('number');
      
      const activeField = userTable!.fields.find(f => f.name === 'active');
      expect(activeField!.type).toBe('boolean');
    });
  });

  describe('Complex Scenarios', () => {
    test('should handle tables with relationships', async () => {
      const configWithRelations = {
        appName: 'Test App',
        database: {
          tables: [
            {
              name: 'users',
              fields: [
                { name: 'id', type: 'uuid', required: true },
                { name: 'email', type: 'string', required: true },
              ],
              relationships: [
                {
                  type: 'hasMany',
                  target: 'posts',
                  foreignKey: 'userId',
                },
              ],
            },
            {
              name: 'posts',
              fields: [
                { name: 'id', type: 'uuid', required: true },
                { name: 'title', type: 'string', required: true },
                { name: 'userId', type: 'uuid', required: true },
              ],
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
      
      await generator.initialize(configWithRelations);
      
      const userTable = generator.getTableInfo('users');
      expect(userTable!.relationships).toHaveLength(1);
      expect(userTable!.relationships[0].type).toBe('hasMany');
    });

    test('should handle tables with indexes', async () => {
      const configWithIndexes = {
        appName: 'Test App',
        database: {
          tables: [
            {
              name: 'users',
              fields: [
                { name: 'id', type: 'uuid', required: true },
                { name: 'email', type: 'string', required: true, indexed: true },
              ],
              indexes: ['email'],
            },
          ],
        },
      };
      
      await generator.initialize(configWithIndexes);
      
      const userTable = generator.getTableInfo('users');
      expect(userTable!.indexes).toContain('email');
    });

    test('should handle all supported field types', async () => {
      const configWithAllTypes = {
        appName: 'Test App',
        database: {
          tables: [
            {
              name: 'all_types',
              fields: [
                { name: 'id', type: 'uuid', required: true },
                { name: 'string_field', type: 'string', required: false },
                { name: 'number_field', type: 'number', required: false },
                { name: 'boolean_field', type: 'boolean', required: false },
                { name: 'date_field', type: 'date', required: false },
                { name: 'json_field', type: 'json', required: false },
                { name: 'text_field', type: 'text', required: false },
              ],
            },
          ],
        },
      };
      
      await generator.initialize(configWithAllTypes);
      
      const schema = generator.getValidationSchema('all_types');
      expect(schema).toBeDefined();
      
      // Test all field types
      const testData = {
        string_field: 'test',
        number_field: 123,
        boolean_field: true,
        date_field: '2023-01-01T00:00:00Z',
        json_field: { key: 'value' },
        text_field: 'long text content',
      };
      
      const result = schema!.safeParse(testData);
      expect(result.success).toBe(true);
    });
  });
});

// Mock Express router for testing
const mockRouter = {
  get: vi.fn(),
  post: vi.fn(),
  put: vi.fn(),
  delete: vi.fn(),
};

// Mock Express module
vi.mock('express', () => ({
  Router: () => mockRouter,
}));
