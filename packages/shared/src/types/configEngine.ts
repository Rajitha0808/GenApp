import { z } from 'zod';

// Table field schema
export const TableFieldSchema = z.object({
  name: z.string().min(1),
  type: z.enum(['string', 'number', 'boolean', 'date', 'json', 'text', 'uuid']),
  required: z.boolean().default(false),
  default: z.any().optional(),
  nullable: z.boolean().default(true),
  unique: z.boolean().default(false),
  indexed: z.boolean().default(false),
});

// Table schema
export const TableSchema = z.object({
  name: z.string().min(1),
  fields: z.array(TableFieldSchema).default([]),
  primaryKey: z.string().optional(),
  indexes: z.array(z.string()).default([]),
  relationships: z.array(z.object({
    type: z.enum(['hasOne', 'hasMany', 'belongsTo', 'manyToMany']),
    target: z.string(),
    foreignKey: z.string().optional(),
  })).default([]),
});

// UI Component schema
export const UIComponentSchema = z.object({
  id: z.string().min(1),
  type: z.enum(['page', 'component', 'layout', 'form', 'table', 'chart', 'modal']),
  name: z.string().min(1),
  path: z.string().optional(),
  props: z.record(z.any()).default({}),
  children: z.array(z.string()).default([]),
  styling: z.object({
    theme: z.string().default('default'),
    responsive: z.boolean().default(true),
    custom: z.record(z.any()).default({}),
  }).default({}),
});

// API Endpoint schema
export const APIEndpointSchema = z.object({
  id: z.string().min(1),
  path: z.string().min(1),
  method: z.enum(['GET', 'POST', 'PUT', 'DELETE', 'PATCH']),
  handler: z.string().optional(),
  middleware: z.array(z.string()).default([]),
  validation: z.object({
    body: z.record(z.any()).optional(),
    query: z.record(z.any()).optional(),
    params: z.record(z.any()).optional(),
  }).default({}),
  responses: z.record(z.object({
    statusCode: z.number(),
    schema: z.record(z.any()).optional(),
  })).default({}),
});

// Main Config Schema
export const AppConfigSchema = z.object({
  appName: z.string().min(1).default('Untitled App'),
  version: z.string().default('1.0.0'),
  description: z.string().optional(),
  database: z.object({
    type: z.enum(['postgresql', 'mysql', 'sqlite']).default('postgresql'),
    connection: z.object({
      host: z.string().default('localhost'),
      port: z.number().default(5432),
      database: z.string().default('app_db'),
      username: z.string().default('user'),
      password: z.string().default('password'),
      url: z.string().optional(),
    }).default({}),
    tables: z.array(TableSchema).default([]),
    migrations: z.object({
      auto: z.boolean().default(true),
      directory: z.string().default('migrations'),
    }).default({}),
  }).default({}),
  ui: z.array(UIComponentSchema).default([]),
  api: z.array(APIEndpointSchema).default([]),
  auth: z.object({
    enabled: z.boolean().default(false),
    type: z.enum(['jwt', 'oauth', 'session']).default('jwt'),
    secret: z.string().optional(),
    providers: z.array(z.string()).default([]),
  }).default({}),
  deployment: z.object({
    environment: z.enum(['development', 'staging', 'production']).default('development'),
    port: z.number().default(3000),
    host: z.string().default('localhost'),
    ssl: z.boolean().default(false),
  }).default({}),
  features: z.object({
    logging: z.boolean().default(true),
    monitoring: z.boolean().default(false),
    caching: z.boolean().default(true),
    i18n: z.boolean().default(false),
  }).default({}),
});

export type TableField = z.infer<typeof TableFieldSchema>;
export type Table = z.infer<typeof TableSchema>;
export type UIComponent = z.infer<typeof UIComponentSchema>;
export type APIEndpoint = z.infer<typeof APIEndpointSchema>;
export type AppConfig = z.infer<typeof AppConfigSchema>;

// Warning types
export interface ConfigWarning {
  path: string;
  message: string;
  severity: 'info' | 'warning' | 'error';
  code: string;
  suggestion?: string;
}

export interface ConfigValidationResult {
  success: boolean;
  config: AppConfig;
  warnings: ConfigWarning[];
  metadata: {
    processedAt: string;
    fieldsProcessed: number;
    fieldsProvided: number;
    defaultsApplied: string[];
    unknownFieldsRemoved: string[];
  };
}
