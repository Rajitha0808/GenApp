import { Router } from 'express';
import { asyncHandler } from '@/middleware/errorHandler';
import { authService } from '@/services/authService';
import { authenticate, AuthenticatedRequest } from '@/middleware/auth';
import { logger } from '@/lib/logger';

const router = Router();

/**
 * POST /api/auth/signup
 * User registration
 */
router.post('/signup', asyncHandler(async (req, res) => {
  const { email, password, name, role } = req.body;

  if (!email || !password) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'MISSING_FIELDS',
        message: 'Email and password are required',
      },
      meta: {
        timestamp: new Date().toISOString(),
      },
    });
  }

  // Validate email format
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'INVALID_EMAIL',
        message: 'Please provide a valid email address',
      },
      meta: {
        timestamp: new Date().toISOString(),
      },
    });
  }

  const result = await authService.signup({
    email: email.toLowerCase(),
    password,
    name,
    role,
  });

  const statusCode = result.success ? 201 : 400;

  res.status(statusCode).json({
    success: result.success,
    data: result.success ? {
      user: result.user,
      token: result.token,
    } : null,
    error: result.error,
    message: result.success ? 'Registration successful' : 'Registration failed',
  });
}));

/**
 * POST /api/auth/login
 * User login
 */
router.post('/login', asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'MISSING_CREDENTIALS',
        message: 'Email and password are required',
      },
      meta: {
        timestamp: new Date().toISOString(),
      },
    });
  }

  const result = await authService.login({
    email: email.toLowerCase(),
    password,
  });

  const statusCode = result.success ? 200 : 401;

  res.status(statusCode).json({
    success: result.success,
    data: result.success ? {
      user: result.user,
      token: result.token,
    } : null,
    error: result.error,
    message: result.success ? 'Login successful' : 'Login failed',
  });
}));

/**
 * POST /api/auth/verify
 * Verify JWT token
 */
router.post('/verify', asyncHandler(async (req, res) => {
  const { token } = req.body;

  if (!token) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'MISSING_TOKEN',
        message: 'Token is required',
      },
      meta: {
        timestamp: new Date().toISOString(),
      },
    });
  }

  const result = await authService.verifyToken(token);

  const statusCode = result.success ? 200 : 401;

  res.status(statusCode).json({
    success: result.success,
    data: result.success ? {
      user: result.user,
    } : null,
    error: result.error,
    message: result.success ? 'Token is valid' : 'Token is invalid',
  });
}));

/**
 * GET /api/auth/me
 * Get current user profile
 */
router.get('/me', authenticate, asyncHandler(async (req: AuthenticatedRequest, res) => {
  const userId = req.user!.id;

  const result = await authService.getUserById(userId);

  const statusCode = result.success ? 200 : 404;

  res.status(statusCode).json({
    success: result.success,
    data: result.success ? {
      user: result.user,
    } : null,
    error: result.error,
    message: result.success ? 'Profile retrieved successfully' : 'Profile not found',
  });
}));

/**
 * PUT /api/auth/profile
 * Update user profile
 */
router.put('/profile', authenticate, asyncHandler(async (req: AuthenticatedRequest, res) => {
  const userId = req.user!.id;
  const { name, email } = req.body;

  if (!name && !email) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'NO_UPDATES',
        message: 'At least one field must be provided for update',
      },
      meta: {
        timestamp: new Date().toISOString(),
      },
    });
  }

  // Validate email format if provided
  if (email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'INVALID_EMAIL',
          message: 'Please provide a valid email address',
        },
        meta: {
          timestamp: new Date().toISOString(),
        },
      });
    }
  }

  const updates: { name?: string; email?: string } = {};
  if (name) updates.name = name;
  if (email) updates.email = email.toLowerCase();

  const result = await authService.updateProfile(userId, updates);

  const statusCode = result.success ? 200 : 400;

  res.status(statusCode).json({
    success: result.success,
    data: result.success ? {
      user: result.user,
    } : null,
    error: result.error,
    message: result.success ? 'Profile updated successfully' : 'Profile update failed',
  });
}));

/**
 * PUT /api/auth/password
 * Change password
 */
router.put('/password', authenticate, asyncHandler(async (req: AuthenticatedRequest, res) => {
  const userId = req.user!.id;
  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'MISSING_PASSWORDS',
        message: 'Current password and new password are required',
      },
      meta: {
        timestamp: new Date().toISOString(),
      },
    });
  }

  const result = await authService.changePassword(userId, currentPassword, newPassword);

  const statusCode = result.success ? 200 : 400;

  res.status(statusCode).json({
    success: result.success,
    data: result.success ? {
      user: result.user,
    } : null,
    error: result.error,
    message: result.success ? 'Password changed successfully' : 'Password change failed',
  });
}));

/**
 * GET /api/auth/stats
 * Get user statistics
 */
router.get('/stats', authenticate, asyncHandler(async (req: AuthenticatedRequest, res) => {
  const userId = req.user!.id;

  const result = await authService.getUserStats(userId);

  const statusCode = result.success ? 200 : 400;

  res.status(statusCode).json({
    success: result.success,
    data: result.success ? result.data : null,
    error: result.error,
    message: result.success ? 'Statistics retrieved successfully' : 'Failed to retrieve statistics',
  });
}));

/**
 * DELETE /api/auth/account
 * Delete user account
 */
router.delete('/account', authenticate, asyncHandler(async (req: AuthenticatedRequest, res) => {
  const userId = req.user!.id;
  const { password } = req.body;

  if (!password) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'MISSING_PASSWORD',
        message: 'Password is required to delete account',
      },
      meta: {
        timestamp: new Date().toISOString(),
      },
    });
  }

  const result = await authService.deleteAccount(userId, password);

  const statusCode = result.success ? 200 : 400;

  res.status(statusCode).json({
    success: result.success,
    data: null,
    error: result.error,
    message: result.success ? 'Account deleted successfully' : 'Account deletion failed',
  });
}));

/**
 * POST /api/auth/logout
 * Logout (client-side token removal)
 */
router.post('/logout', authenticate, asyncHandler(async (req: AuthenticatedRequest, res) => {
  // In a JWT-based system, logout is typically handled client-side
  // by removing the token from storage
  logger.info('User logged out', { userId: req.user!.id });

  res.status(200).json({
    success: true,
    data: null,
    message: 'Logout successful',
  });
}));

/**
 * GET /api/auth/health
 * Health check for auth service
 */
router.get('/health', asyncHandler(async (req, res) => {
  const healthStatus = {
    status: 'healthy',
    timestamp: new Date().toISOString(),
    auth: {
      available: true,
      jwtEnabled: true,
      bcryptEnabled: true,
    },
    memory: {
      used: process.memoryUsage(),
    },
  };

  res.status(200).json({
    success: true,
    data: healthStatus,
    message: 'Auth service is healthy',
  });
}));

export { router as authRoutes };
