import { describe, test, expect } from 'vitest';
import { configEngine } from '../config/engine';
import { AppConfig } from '../types/configEngine';

describe('ConfigEngine', () => {
  describe('Basic Processing', () => {
    test('should process valid config successfully', () => {
      const validConfig = {
        appName: 'Test App',
        version: '1.0.0',
        description: 'A test application',
      };

      const result = configEngine.process(validConfig);

      expect(result.success).toBe(true);
      expect(result.config.appName).toBe('Test App');
      expect(result.config.version).toBe('1.0.0');
      expect(result.config.description).toBe('A test application');
      expect(result.warnings).toHaveLength(0);
    });

    test('should apply defaults for missing fields', () => {
      const partialConfig = {
        appName: 'Test App',
      };

      const result = configEngine.process(partialConfig);

      expect(result.success).toBe(true);
      expect(result.config.appName).toBe('Test App');
      expect(result.config.version).toBe('1.0.0'); // Default applied
      expect(result.metadata.defaultsApplied).toContain('version');
      expect(result.warnings.some(w => w.code === 'MISSING_FIELD')).toBe(true);
    });

    test('should handle null/undefined input gracefully', () => {
      const result1 = configEngine.process(null);
      const result2 = configEngine.process(undefined);

      expect(result1.success).toBe(false);
      expect(result2.success).toBe(false);
      expect(result1.config.appName).toBe('Untitled App'); // Default
      expect(result2.config.appName).toBe('Untitled App'); // Default
      expect(result1.warnings.some(w => w.code === 'NULL_INPUT')).toBe(true);
      expect(result2.warnings.some(w => w.code === 'NULL_INPUT')).toBe(true);
    });

    test('should handle invalid input types', () => {
      const invalidInputs = ['string', 123, true, [], () => {}];

      invalidInputs.forEach(input => {
        const result = configEngine.process(input);
        expect(result.success).toBe(false);
        expect(result.config.appName).toBe('Untitled App'); // Default
        expect(result.warnings.some(w => w.code === 'INVALID_TYPE')).toBe(true);
      });
    });
  });

  describe('Unknown Fields Handling', () => {
    test('should ignore unknown fields and create warnings', () => {
      const configWithUnknownFields = {
        appName: 'Test App',
        unknownField: 'should be ignored',
        anotherUnknown: { nested: 'value' },
        database: {
          type: 'postgresql',
          unknownDbField: 'ignored',
        },
      };

      const result = configEngine.process(configWithUnknownFields);

      expect(result.success).toBe(true);
      expect(result.config.appName).toBe('Test App');
      expect(result.metadata.unknownFieldsRemoved).toContain('unknownField');
      expect(result.metadata.unknownFieldsRemoved).toContain('anotherUnknown');
      expect(result.metadata.unknownFieldsRemoved).toContain('database.unknownDbField');
      expect(result.warnings.some(w => w.code === 'UNKNOWN_FIELD')).toBe(true);
    });
  });

  describe('Database Configuration', () => {
    test('should process valid database config', () => {
      const config = {
        appName: 'Test App',
        database: {
          type: 'postgresql',
          connection: {
            host: 'localhost',
            port: 5432,
            database: 'test_db',
          },
          tables: [
            {
              name: 'users',
              fields: [
                {
                  name: 'id',
                  type: 'uuid',
                  required: true,
                },
                {
                  name: 'email',
                  type: 'string',
                  required: true,
                },
              ],
            },
          ],
        },
      };

      const result = configEngine.process(config);

      expect(result.success).toBe(true);
      expect(result.config.database.type).toBe('postgresql');
      expect(result.config.database.tables).toHaveLength(1);
      expect(result.config.database.tables[0].name).toBe('users');
      expect(result.config.database.tables[0].fields).toHaveLength(2);
    });

    test('should handle missing table fields', () => {
      const config = {
        appName: 'Test App',
        database: {
          tables: [
            {
              name: 'incomplete_table',
              // Missing fields array
            },
            {
              name: 'table_with_invalid_fields',
              fields: [
                {
                  name: 'valid_field',
                  type: 'string',
                },
                {
                  name: 'invalid_field',
                  type: 'invalid_type', // Invalid enum value
                },
              ],
            },
          ],
        },
      };

      const result = configEngine.process(config);

      expect(result.success).toBe(true); // Should still succeed with warnings
      expect(result.warnings.some(w => w.code === 'INVALID_ENUM')).toBe(true);
      expect(result.config.database.tables).toHaveLength(2);
    });
  });

  describe('UI Configuration', () => {
    test('should process valid UI components', () => {
      const config = {
        appName: 'Test App',
        ui: [
          {
            id: 'home-page',
            type: 'page',
            name: 'HomePage',
            path: '/',
            props: {
              title: 'Welcome',
            },
          },
          {
            id: 'header',
            type: 'component',
            name: 'Header',
            styling: {
              theme: 'dark',
            },
          },
        ],
      };

      const result = configEngine.process(config);

      expect(result.success).toBe(true);
      expect(result.config.ui).toHaveLength(2);
      expect(result.config.ui[0].type).toBe('page');
      expect(result.config.ui[1].styling.theme).toBe('dark');
    });

    test('should handle unknown UI types', () => {
      const config = {
        appName: 'Test App',
        ui: [
          {
            id: 'invalid-component',
            type: 'unknown_type' as any, // Invalid enum value
            name: 'InvalidComponent',
          },
        ],
      };

      const result = configEngine.process(config);

      expect(result.success).toBe(true); // Should still succeed with warnings
      expect(result.warnings.some(w => w.code === 'INVALID_ENUM')).toBe(true);
    });
  });

  describe('API Configuration', () => {
    test('should process valid API endpoints', () => {
      const config = {
        appName: 'Test App',
        api: [
          {
            id: 'get-users',
            path: '/api/users',
            method: 'GET',
            handler: 'getUsersHandler',
            middleware: ['auth'],
            validation: {
              query: {
                page: 'number',
                limit: 'number',
              },
            },
          },
        ],
      };

      const result = configEngine.process(config);

      expect(result.success).toBe(true);
      expect(result.config.api).toHaveLength(1);
      expect(result.config.api[0].method).toBe('GET');
      expect(result.config.api[0].validation.query).toBeDefined();
    });
  });

  describe('Edge Cases', () => {
    test('should handle deeply nested invalid data', () => {
      const deeplyNestedConfig = {
        appName: 'Test App',
        database: {
          type: 'postgresql',
          connection: {
            host: 'localhost',
            port: 'invalid_port', // Should be number
            database: 'test_db',
            credentials: {
              // Unknown nested object
              username: 'user',
              password: 'pass',
            },
          },
          tables: [
            {
              name: 'users',
              fields: [
                {
                  name: 'id',
                  type: 'uuid',
                  required: 'true', // Should be boolean
                  default: null,
                },
              ],
            },
          ],
        },
      };

      const result = configEngine.process(deeplyNestedConfig);

      expect(result.success).toBe(true); // Should succeed with warnings
      expect(result.warnings.length).toBeGreaterThan(0);
      expect(result.warnings.some(w => w.code === 'INVALID_TYPE')).toBe(true);
      expect(result.metadata.unknownFieldsRemoved.length).toBeGreaterThan(0);
    });

    test('should handle empty arrays and objects', () => {
      const config = {
        appName: 'Test App',
        database: {
          tables: [],
        },
        ui: [],
        api: [],
        auth: {},
        deployment: {},
        features: {},
      };

      const result = configEngine.process(config);

      expect(result.success).toBe(true);
      expect(result.config.database.tables).toHaveLength(0);
      expect(result.config.ui).toHaveLength(0);
      expect(result.config.api).toHaveLength(0);
    });

    test('should handle circular references gracefully', () => {
      const circularConfig: any = {
        appName: 'Test App',
      };
      
      // Create circular reference
      circularConfig.self = circularConfig;

      const result = configEngine.process(circularConfig);

      expect(result.success).toBe(true);
      expect(result.config.appName).toBe('Test App');
      // The circular reference should be ignored
    });
  });

  describe('Validation Method', () => {
    test('validate method should work like process but without modification', () => {
      const config = {
        appName: 'Test App',
        unknownField: 'should be ignored',
      };

      const result = configEngine.validate(config);

      expect(result.success).toBe(true);
      expect(result.config.appName).toBe('Test App');
      expect(result.warnings.some(w => w.code === 'UNKNOWN_FIELD')).toBe(true);
    });
  });

  describe('Warning System', () => {
    test('should generate appropriate warnings with correct severity', () => {
      const config = {
        appName: 'Test App',
        database: {
          type: 'invalid_db' as any,
        },
        version: 123, // Invalid type
      };

      const result = configEngine.process(config);

      expect(result.warnings.length).toBeGreaterThan(0);
      
      const warnings = result.warnings;
      expect(warnings.some(w => w.severity === 'warning')).toBe(true);
      expect(warnings.some(w => w.code === 'INVALID_ENUM')).toBe(true);
      expect(warnings.some(w => w.code === 'INVALID_TYPE')).toBe(true);
      
      // Check that warnings have suggestions
      const warningWithSuggestion = warnings.find(w => w.suggestion);
      expect(warningWithSuggestion).toBeDefined();
      expect(warningWithSuggestion!.suggestion).toBeDefined();
    });

    test('should track metadata correctly', () => {
      const config = {
        appName: 'Test App',
        version: '1.0.0',
        unknownField: 'ignored',
      };

      const result = configEngine.process(config);

      expect(result.metadata.fieldsProvided).toBeGreaterThan(0);
      expect(result.metadata.fieldsProcessed).toBeGreaterThan(0);
      expect(result.metadata.processedAt).toBeDefined();
      expect(result.metadata.unknownFieldsRemoved).toContain('unknownField');
    });
  });

  describe('Performance and Safety', () => {
    test('should handle large configurations efficiently', () => {
      const largeConfig = {
        appName: 'Large App',
        database: {
          tables: Array.from({ length: 100 }, (_, i) => ({
            name: `table_${i}`,
            fields: Array.from({ length: 10 }, (_, j) => ({
              name: `field_${j}`,
              type: 'string',
              required: j === 0,
            })),
          })),
        },
        ui: Array.from({ length: 50 }, (_, i) => ({
          id: `component_${i}`,
          type: 'component',
          name: `Component ${i}`,
        })),
      };

      const startTime = Date.now();
      const result = configEngine.process(largeConfig);
      const endTime = Date.now();

      expect(result.success).toBe(true);
      expect(result.config.database.tables).toHaveLength(100);
      expect(result.config.ui).toHaveLength(50);
      expect(endTime - startTime).toBeLessThan(1000); // Should process within 1 second
    });

    test('should never crash on any input', () => {
      const problematicInputs = [
        null,
        undefined,
        '',
        0,
        false,
        [],
        {},
        { constructor: { name: 'Object' } },
        new Date(),
        /regex/,
        new Error('test'),
        Buffer.from('test'),
      ];

      problematicInputs.forEach(input => {
        expect(() => {
          const result = configEngine.process(input);
          expect(result).toBeDefined();
          expect(result.config).toBeDefined();
          expect(result.warnings).toBeDefined();
          expect(result.metadata).toBeDefined();
        }).not.toThrow();
      });
    });
  });
});
