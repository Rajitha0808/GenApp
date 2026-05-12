import { z } from 'zod';

// Base configuration schema
export const BaseConfigSchema = z.object({
  name: z.string().min(1, 'App name is required'),
  version: z.string().min(1, 'Version is required'),
  description: z.string().optional(),
});

// Component configuration schema
export const ComponentConfigSchema = z.object({
  id: z.string().min(1, 'Component ID is required'),
  type: z.enum(['page', 'component', 'layout', 'api']),
  name: z.string().min(1, 'Component name is required'),
  path: z.string().optional(),
  props: z.record(z.any()).optional(),
  dependencies: z.array(z.string()).optional(),
});

// Route configuration schema
export const RouteConfigSchema = z.object({
  path: z.string().min(1, 'Route path is required'),
  component: z.string().min(1, 'Component reference is required'),
  method: z.enum(['GET', 'POST', 'PUT', 'DELETE', 'PATCH']).optional(),
  middleware: z.array(z.string()).optional(),
});

// Database configuration schema
export const DatabaseConfigSchema = z.object({
  type: z.enum(['postgresql', 'mysql', 'sqlite']),
  connection: z.object({
    host: z.string().optional(),
    port: z.number().optional(),
    database: z.string().min(1, 'Database name is required'),
    username: z.string().optional(),
    password: z.string().optional(),
    url: z.string().optional(),
  }),
  models: z.array(z.object({
    name: z.string().min(1, 'Model name is required'),
    fields: z.record(z.object({
      type: z.string(),
      required: z.boolean().optional(),
      default: z.any().optional(),
    })),
  })).optional(),
});

// Full application configuration schema
export const AppConfigSchema = z.object({
  app: BaseConfigSchema,
  components: z.array(ComponentConfigSchema).optional(),
  routes: z.array(RouteConfigSchema).optional(),
  database: DatabaseConfigSchema.optional(),
  build: z.object({
    outputDir: z.string().default('dist'),
    publicPath: z.string().default('/'),
    optimization: z.boolean().default(true),
  }).optional(),
});

// Type exports
export type BaseConfig = z.infer<typeof BaseConfigSchema>;
export type ComponentConfig = z.infer<typeof ComponentConfigSchema>;
export type RouteConfig = z.infer<typeof RouteConfigSchema>;
export type DatabaseConfig = z.infer<typeof DatabaseConfigSchema>;
export type AppConfig = z.infer<typeof AppConfigSchema>;

// Validation errors
export interface ValidationError {
  path: string;
  message: string;
  code: string;
}

// Configuration loader options
export interface ConfigLoaderOptions {
  strict?: boolean;
  allowUnknownKeys?: boolean;
  validateOnLoad?: boolean;
}
