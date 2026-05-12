import express, { Express } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';

import { logger } from '@/lib/logger';
import { errorHandler } from '@/middleware/errorHandler';

import { configRoutes } from '@/routes/config';
import { configEngineRoutes } from '@/routes/configEngine';
import { schemaRoutes } from '@/routes/schema';
import { authRoutes } from '@/routes/auth';
import { csvImportRoutes } from '@/routes/csvImport';
import { localizationRoutes } from '@/routes/localization';

import { initDatabase } from './lib/database';

// Load environment variables
dotenv.config();

// Create express app
const app: Express = express();

const PORT = process.env.PORT || 3001;

// ======================
// Middleware
// ======================

app.use(helmet());

app.use(
  cors({
    origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
    credentials: true,
  })
);

app.use(express.json({ limit: '10mb' }));

app.use(
  express.urlencoded({
    extended: true,
  })
);

// ======================
// Logger Middleware
// ======================

app.use((req, res, next) => {
  logger.info(`${req.method} ${req.path}`, {
    ip: req.ip,
    userAgent: req.get('User-Agent'),
  });

  next();
});

// ======================
// Routes
// ======================

app.use('/api/config', configRoutes);

app.use('/api/config-engine', configEngineRoutes);

app.use('/api/schema', schemaRoutes);

app.use('/api/auth', authRoutes);

app.use('/api/csv', csvImportRoutes);

app.use('/api/localization', localizationRoutes);

// ======================
// Health Route
// ======================

app.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    status: 'OK',
    timestamp: new Date().toISOString(),
    service: 'backend',
  });
});

// ======================
// Error Handler
// ======================

app.use(errorHandler);

// ======================
// Start Server
// ======================

async function startServer() {
  try {
    // Initialize database
    await initDatabase();

    logger.info('Database initialized successfully');

    // Start Express server
    app.listen(PORT, () => {
      logger.info(`Server running on port ${PORT}`);

      logger.info(
        `Health URL: http://localhost:${PORT}/health`
      );
    });
  } catch (error) {
    logger.error('Failed to start server', {
      error,
    });

    process.exit(1);
  }
}

// Start app
startServer();

export default app;