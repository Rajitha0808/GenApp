import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { logger } from '@/lib/logger';

export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    email: string;
    role: string;
  };
}

export interface JWTPayload {
  id: string;
  email: string;
  role: string;
  iat?: number;
  exp?: number;
}

export class AuthMiddleware {
  private static readonly JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';
  private static readonly JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

  /**
   * Generate JWT token for user
   */
  static generateToken(payload: Omit<JWTPayload, 'iat' | 'exp'>): string {
    try {
      return jwt.sign(payload, this.JWT_SECRET, {
        expiresIn: this.JWT_EXPIRES_IN,
      });
    } catch (error) {
      logger.error('Failed to generate JWT token', { error });
      throw new Error('Token generation failed');
    }
  }

  /**
   * Verify and decode JWT token
   */
  static verifyToken(token: string): JWTPayload {
    try {
      return jwt.verify(token, this.JWT_SECRET) as JWTPayload;
    } catch (error) {
      if (error instanceof jwt.TokenExpiredError) {
        throw new Error('Token expired');
      } else if (error instanceof jwt.JsonWebTokenError) {
        throw new Error('Invalid token');
      } else {
        logger.error('JWT verification error', { error });
        throw new Error('Token verification failed');
      }
    }
  }

  /**
   * Extract token from request headers
   */
  static extractToken(req: Request): string | null {
    const authHeader = req.headers.authorization;
    
    if (!authHeader) {
      return null;
    }

    // Handle "Bearer token" format
    if (authHeader.startsWith('Bearer ')) {
      return authHeader.substring(7);
    }

    // Return raw token (for backward compatibility)
    return authHeader;
  }

  /**
   * Authentication middleware
   */
  static authenticate(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
    try {
      const token = this.extractToken(req);

      if (!token) {
        res.status(401).json({
          success: false,
          error: {
            code: 'NO_TOKEN',
            message: 'Authentication token is required',
          },
          meta: {
            timestamp: new Date().toISOString(),
          },
        });
        return;
      }

      const payload = this.verifyToken(token);
      
      // Attach user info to request
      req.user = {
        id: payload.id,
        email: payload.email,
        role: payload.role,
      };

      next();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Authentication failed';
      
      res.status(401).json({
        success: false,
        error: {
          code: 'INVALID_TOKEN',
          message,
        },
        meta: {
          timestamp: new Date().toISOString(),
        },
      });
    }
  }

  /**
   * Optional authentication middleware (doesn't fail if no token)
   */
  static optionalAuthenticate(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
    try {
      const token = this.extractToken(req);

      if (token) {
        const payload = this.verifyToken(token);
        req.user = {
          id: payload.id,
          email: payload.email,
          role: payload.role,
        };
      }

      next();
    } catch (error) {
      // Optional auth doesn't fail, just continue without user info
      logger.warn('Optional authentication failed', { error });
      next();
    }
  }

  /**
   * Role-based authorization middleware
   */
  static authorize(roles: string[]) {
    return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
      if (!req.user) {
        res.status(401).json({
          success: false,
          error: {
            code: 'AUTHENTICATION_REQUIRED',
            message: 'Authentication is required',
          },
          meta: {
            timestamp: new Date().toISOString(),
          },
        });
        return;
      }

      if (!roles.includes(req.user.role)) {
        res.status(403).json({
          success: false,
          error: {
            code: 'INSUFFICIENT_PERMISSIONS',
            message: 'Insufficient permissions to access this resource',
          },
          meta: {
            timestamp: new Date().toISOString(),
          },
        });
        return;
      }

      next();
    };
  }

  /**
   * User ownership middleware (ensure user can only access their own data)
   */
  static requireOwnership(userIdParam: string = 'userId') {
    return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
      if (!req.user) {
        res.status(401).json({
          success: false,
          error: {
            code: 'AUTHENTICATION_REQUIRED',
            message: 'Authentication is required',
          },
          meta: {
            timestamp: new Date().toISOString(),
          },
        });
        return;
      }

      const requestedUserId = req.params[userIdParam] || req.body[userIdParam];
      
      if (requestedUserId !== req.user.id && req.user.role !== 'admin') {
        res.status(403).json({
          success: false,
          error: {
            code: 'ACCESS_DENIED',
            message: 'You can only access your own data',
          },
          meta: {
            timestamp: new Date().toISOString(),
          },
        });
        return;
      }

      next();
    };
  }

  /**
   * Get token expiration time
   */
  static getTokenExpiration(token: string): Date | null {
    try {
      const decoded = jwt.decode(token) as JWTPayload;
      if (decoded && decoded.exp) {
        return new Date(decoded.exp * 1000);
      }
      return null;
    } catch (error) {
      logger.error('Failed to decode token for expiration', { error });
      return null;
    }
  }

  /**
   * Check if token is expired
   */
  static isTokenExpired(token: string): boolean {
    const expiration = this.getTokenExpiration(token);
    return expiration ? expiration < new Date() : false;
  }

  /**
   * Refresh token (extend expiration)
   */
  static refreshToken(token: string): string | null {
    try {
      const payload = this.verifyToken(token);
      
      // Remove iat and exp to generate fresh token
      const { iat, exp, ...freshPayload } = payload;
      
      return this.generateToken(freshPayload);
    } catch (error) {
      logger.error('Failed to refresh token', { error });
      return null;
    }
  }
}

// Export convenience functions
export const authenticate = AuthMiddleware.authenticate;
export const optionalAuthenticate = AuthMiddleware.optionalAuthenticate;
export const authorize = AuthMiddleware.authorize;
export const requireOwnership = AuthMiddleware.requireOwnership;
export const generateToken = AuthMiddleware.generateToken;
export const verifyToken = AuthMiddleware.verifyToken;
