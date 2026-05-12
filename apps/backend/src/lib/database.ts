import { PrismaClient } from '@prisma/client';
import { logger } from './logger';

// Global prisma instance
let prisma: PrismaClient;

// Initialize Prisma client
export const initDatabase = (): PrismaClient => {
  if (!prisma) {
    prisma = new PrismaClient({
      log: [
        {
          emit: 'event',
          level: 'query',
        },
        {
          emit: 'event',
          level: 'error',
        },
        {
          emit: 'event',
          level: 'info',
        },
        {
          emit: 'event',
          level: 'warn',
        },
      ],
    });

    // Log database queries in development
    prisma.$on('query', (e) => {
      logger.debug('Database query', {
        query: e.query,
        params: e.params,
        duration: e.duration,
        timestamp: e.timestamp,
      });
    });

    // Log database errors
    prisma.$on('error', (e) => {
      logger.error('Database error', {
        message: e.message,
        target: e.target,
      });
    });

    // Log database info
    prisma.$on('info', (e) => {
      logger.info('Database info', {
        message: e.message,
        target: e.target,
      });
    });

    // Log database warnings
    prisma.$on('warn', (e) => {
      logger.warn('Database warning', {
        message: e.message,
        target: e.target,
      });
    });

    logger.info('Database initialized successfully');
  }

  return prisma;
};

// Get database instance
export const getDatabase = (): PrismaClient => {
  if (!prisma) {
    throw new Error('Database not initialized. Call initDatabase() first.');
  }
  return prisma;
};

// Disconnect from database
export const disconnectDatabase = async (): Promise<void> => {
  if (prisma) {
    await prisma.$disconnect();
    logger.info('Database disconnected');
  }
};

// Health check for database
export const checkDatabaseHealth = async (): Promise<boolean> => {
  try {
    const db = getDatabase();
    await db.$queryRaw`SELECT 1`;
    logger.info('Database health check passed');
    return true;
  } catch (error) {
    logger.error('Database health check failed', { error });
    return false;
  }
};

export { prisma };
