import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import { logger } from '@/lib/logger';
import { generateToken, verifyToken } from '@/middleware/auth';

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface SignupCredentials {
  email: string;
  password: string;
  name?: string;
  role?: string;
}

export interface AuthResult {
  success: boolean;
  user?: {
    id: string;
    email: string;
    name?: string;
    role: string;
    createdAt: string;
  };
  token?: string;
  error?: {
    code: string;
    message: string;
  };
}

export class AuthService {
  private prisma: PrismaClient;

  constructor() {
    this.prisma = new PrismaClient();
  }

  /**
   * User registration
   */
  async signup(credentials: SignupCredentials): Promise<AuthResult> {
    try {
      const { email, password, name, role = 'user' } = credentials;

      // Check if user already exists
      const existingUser = await this.prisma.user.findUnique({
        where: { email },
      });

      if (existingUser) {
        return {
          success: false,
          error: {
            code: 'USER_EXISTS',
            message: 'User with this email already exists',
          },
        };
      }

      // Validate password strength
      if (password.length < 8) {
        return {
          success: false,
          error: {
            code: 'WEAK_PASSWORD',
            message: 'Password must be at least 8 characters long',
          },
        };
      }

      // Hash password
      const hashedPassword = await bcrypt.hash(password, 12);

      // Create user
      const user = await this.prisma.user.create({
        data: {
          email,
          password: hashedPassword,
          name: name || email.split('@')[0],
          role,
        },
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          createdAt: true,
        },
      });

      // Generate JWT token
      const token = generateToken({
        id: user.id,
        email: user.email,
        role: user.role,
      });

      logger.info('User registered successfully', { userId: user.id, email: user.email });

      return {
        success: true,
        user,
        token,
      };
    } catch (error) {
      logger.error('Signup error', { error });
      return {
        success: false,
        error: {
          code: 'SIGNUP_ERROR',
          message: 'Registration failed. Please try again.',
        },
      };
    }
  }

  /**
   * User login
   */
  async login(credentials: LoginCredentials): Promise<AuthResult> {
    try {
      const { email, password } = credentials;

      // Find user
      const user = await this.prisma.user.findUnique({
        where: { email },
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          password: true,
          createdAt: true,
        },
      });

      if (!user) {
        return {
          success: false,
          error: {
            code: 'INVALID_CREDENTIALS',
            message: 'Invalid email or password',
          },
        };
      }

      // Verify password
      const isPasswordValid = await bcrypt.compare(password, user.password);

      if (!isPasswordValid) {
        return {
          success: false,
          error: {
            code: 'INVALID_CREDENTIALS',
            message: 'Invalid email or password',
          },
        };
      }

      // Generate JWT token
      const token = generateToken({
        id: user.id,
        email: user.email,
        role: user.role,
      });

      // Remove password from user object
      const { password: _, ...userWithoutPassword } = user;

      logger.info('User logged in successfully', { userId: user.id, email: user.email });

      return {
        success: true,
        user: userWithoutPassword,
        token,
      };
    } catch (error) {
      logger.error('Login error', { error });
      return {
        success: false,
        error: {
          code: 'LOGIN_ERROR',
          message: 'Login failed. Please try again.',
        },
      };
    }
  }

  /**
   * Verify JWT token and get user
   */
  async verifyToken(token: string): Promise<AuthResult> {
    try {
      const payload = verifyToken(token);

      // Get user from database
      const user = await this.prisma.user.findUnique({
        where: { id: payload.id },
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          createdAt: true,
        },
      });

      if (!user) {
        return {
          success: false,
          error: {
            code: 'USER_NOT_FOUND',
            message: 'User not found',
          },
        };
      }

      return {
        success: true,
        user,
      };
    } catch (error) {
      logger.error('Token verification error', { error });
      return {
        success: false,
        error: {
          code: 'INVALID_TOKEN',
          message: 'Invalid or expired token',
        },
      };
    }
  }

  /**
   * Change user password
   */
  async changePassword(userId: string, currentPassword: string, newPassword: string): Promise<AuthResult> {
    try {
      // Get user with password
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          password: true,
          createdAt: true,
        },
      });

      if (!user) {
        return {
          success: false,
          error: {
            code: 'USER_NOT_FOUND',
            message: 'User not found',
          },
        };
      }

      // Verify current password
      const isCurrentPasswordValid = await bcrypt.compare(currentPassword, user.password);

      if (!isCurrentPasswordValid) {
        return {
          success: false,
          error: {
            code: 'INVALID_CURRENT_PASSWORD',
            message: 'Current password is incorrect',
          },
        };
      }

      // Validate new password
      if (newPassword.length < 8) {
        return {
          success: false,
          error: {
            code: 'WEAK_PASSWORD',
            message: 'New password must be at least 8 characters long',
          },
        };
      }

      // Hash new password
      const hashedNewPassword = await bcrypt.hash(newPassword, 12);

      // Update password
      await this.prisma.user.update({
        where: { id: userId },
        data: { password: hashedNewPassword },
      });

      // Remove password from user object
      const { password: _, ...userWithoutPassword } = user;

      logger.info('Password changed successfully', { userId: user.id });

      return {
        success: true,
        user: userWithoutPassword,
      };
    } catch (error) {
      logger.error('Password change error', { error });
      return {
        success: false,
        error: {
          code: 'PASSWORD_CHANGE_ERROR',
          message: 'Failed to change password. Please try again.',
        },
      };
    }
  }

  /**
   * Update user profile
   */
  async updateProfile(userId: string, updates: { name?: string; email?: string }): Promise<AuthResult> {
    try {
      // Check if email is being updated and already exists
      if (updates.email) {
        const existingUser = await this.prisma.user.findUnique({
          where: { email: updates.email },
        });

        if (existingUser && existingUser.id !== userId) {
          return {
            success: false,
            error: {
              code: 'EMAIL_EXISTS',
              message: 'Email is already in use by another account',
            },
          };
        }
      }

      // Update user
      const user = await this.prisma.user.update({
        where: { id: userId },
        data: updates,
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          createdAt: true,
        },
      });

      logger.info('Profile updated successfully', { userId });

      return {
        success: true,
        user,
      };
    } catch (error) {
      logger.error('Profile update error', { error });
      return {
        success: false,
        error: {
          code: 'PROFILE_UPDATE_ERROR',
          message: 'Failed to update profile. Please try again.',
        },
      };
    }
  }

  /**
   * Get user by ID
   */
  async getUserById(userId: string): Promise<AuthResult> {
    try {
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          createdAt: true,
        },
      });

      if (!user) {
        return {
          success: false,
          error: {
            code: 'USER_NOT_FOUND',
            message: 'User not found',
          },
        };
      }

      return {
        success: true,
        user,
      };
    } catch (error) {
      logger.error('Get user error', { error });
      return {
        success: false,
        error: {
          code: 'GET_USER_ERROR',
          message: 'Failed to get user information',
        },
      };
    }
  }

  /**
   * Delete user account
   */
  async deleteAccount(userId: string, password: string): Promise<AuthResult> {
    try {
      // Get user with password
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        select: { password: true },
      });

      if (!user) {
        return {
          success: false,
          error: {
            code: 'USER_NOT_FOUND',
            message: 'User not found',
          },
        };
      }

      // Verify password
      const isPasswordValid = await bcrypt.compare(password, user.password);

      if (!isPasswordValid) {
        return {
          success: false,
          error: {
            code: 'INVALID_PASSWORD',
            message: 'Invalid password',
          },
        };
      }

      // Delete user (cascade delete will handle related data)
      await this.prisma.user.delete({
        where: { id: userId },
      });

      logger.info('Account deleted successfully', { userId });

      return {
        success: true,
      };
    } catch (error) {
      logger.error('Account deletion error', { error });
      return {
        success: false,
        error: {
          code: 'DELETE_ACCOUNT_ERROR',
          message: 'Failed to delete account. Please try again.',
        },
      };
    }
  }

  /**
   * Get user statistics
   */
  async getUserStats(userId: string): Promise<any> {
    try {
      const [
        userCount,
        postsCount,
        // Add more stats as needed
      ] = await Promise.all([
        this.prisma.user.count(),
        this.prisma.post.count({ where: { userId } }),
      ]);

      return {
        success: true,
        data: {
          totalUsers: userCount,
          userPosts: postsCount,
        },
      };
    } catch (error) {
      logger.error('Get user stats error', { error });
      return {
        success: false,
        error: {
          code: 'STATS_ERROR',
          message: 'Failed to get user statistics',
        },
      };
    }
  }
}

export const authService = new AuthService();
