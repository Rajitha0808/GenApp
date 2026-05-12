import { 
  Notification, 
  NotificationType, 
  EmailNotification,
  NotificationPreferences,
  NotificationService as INotificationService
} from '@config-app-generator/shared';
import { logger } from '@/lib/logger';
import { getEventBus } from '@config-app-generator/shared';

export class NotificationService implements INotificationService {
  private static instance: NotificationService;
  private notifications: Map<string, Notification> = new Map();
  private emailQueue: EmailNotification[] = [];
  private preferences: Map<string, NotificationPreferences> = new Map();
  private eventBus = getEventBus();

  private constructor() {
    this.setupEventHandlers();
  }

  /**
   * Get singleton instance
   */
  static getInstance(): NotificationService {
    if (!NotificationService.instance) {
      NotificationService.instance = new NotificationService();
    }
    return NotificationService.instance;
  }

  /**
   * Create a notification
   */
  async createNotification(notificationData: Omit<Notification, 'id' | 'timestamp'>): Promise<Notification> {
    const notification: Notification = {
      id: this.generateNotificationId(),
      timestamp: new Date().toISOString(),
      ...notificationData,
    };

    // Store notification
    this.notifications.set(notification.id, notification);

    // Log notification creation
    logger.info('Notification created', {
      id: notification.id,
      type: notification.type,
      title: notification.title,
      userId: notification.userId,
    });

    // Emit notification event
    this.eventBus.emit({
      id: this.generateEventId(),
      type: 'form_submitted', // Generic event type
      timestamp: new Date().toISOString(),
      source: 'notification-service',
      data: { notification },
      userId: notification.userId,
    });

    return notification;
  }

  /**
   * Get notifications for a user
   */
  async getNotifications(userId?: string): Promise<Notification[]> {
    const notifications = Array.from(this.notifications.values());

    if (userId) {
      return notifications.filter(n => n.userId === userId);
    }

    return notifications;
  }

  /**
   * Mark notification as read
   */
  async markAsRead(notificationId: string): Promise<void> {
    const notification = this.notifications.get(notificationId);
    if (notification) {
      notification.read = true;
      this.notifications.set(notificationId, notification);
      
      logger.info('Notification marked as read', { notificationId });
    }
  }

  /**
   * Delete notification
   */
  async deleteNotification(notificationId: string): Promise<void> {
    const deleted = this.notifications.delete(notificationId);
    
    if (deleted) {
      logger.info('Notification deleted', { notificationId });
    }
  }

  /**
   * Send email notification
   */
  async sendEmail(emailData: Omit<EmailNotification, 'id' | 'sent' | 'sentAt'>): Promise<EmailNotification> {
    const email: EmailNotification = {
      id: this.generateEmailId(),
      sent: false,
      ...emailData,
    };

    // Add to queue
    this.emailQueue.push(email);

    // Process email (mock implementation)
    await this.processEmail(email);

    return email;
  }

  /**
   * Process email (mock implementation)
   */
  private async processEmail(email: EmailNotification): Promise<void> {
    try {
      // Simulate email sending delay
      await new Promise(resolve => setTimeout(resolve, 1000));

      // Mock email sending success
      email.sent = true;
      email.sentAt = new Date().toISOString();

      logger.info('Email sent successfully', {
        id: email.id,
        to: email.to,
        subject: email.subject,
      });

      // Create notification for email sent
      if (email.to) {
        await this.createNotification({
          type: 'email_sent',
          title: 'Email Sent',
          message: `Email "${email.subject}" has been sent to ${email.to}`,
          userId: email.to.split('@')[0], // Extract username from email
          metadata: { emailId: email.id },
        });
      }
    } catch (error) {
      email.sent = false;
      email.error = error instanceof Error ? error.message : 'Unknown error';
      
      logger.error('Failed to send email', {
        id: email.id,
        to: email.to,
        subject: email.subject,
        error: email.error,
      });
    }
  }

  /**
   * Setup event handlers for form submissions
   */
  private setupEventHandlers(): void {
    // Handle form submission events
    this.eventBus.on('form_submitted', async (event) => {
      await this.handleFormSubmission(event);
    });

    // Handle form validation events
    this.eventBus.on('form_validated', async (event) => {
      await this.handleFormValidation(event);
    });

    // Handle form error events
    this.eventBus.on('form_error', async (event) => {
      await this.handleFormError(event);
    });

    // Handle user registration events
    this.eventBus.on('user_registered', async (event) => {
      await this.handleUserRegistration(event);
    });

    // Handle data import events
    this.eventBus.on('data_imported', async (event) => {
      await this.handleDataImport(event);
    });
  }

  /**
   * Handle form submission events
   */
  private async handleFormSubmission(event: any): Promise<void> {
    const { formName, formData, userId } = event.data;

    // Create success notification
    await this.createNotification({
      type: 'success',
      title: 'Form Submitted Successfully',
      message: `Your ${formName || 'form'} has been submitted successfully.`,
      userId,
      metadata: {
        formName,
        submittedAt: new Date().toISOString(),
      },
    });

    // Send confirmation email if enabled
    const preferences = this.getUserPreferences(userId);
    if (preferences?.emailNotifications) {
      await this.sendEmail({
        to: `${userId}@example.com`, // Mock email
        subject: `Form Submission Confirmation - ${formName}`,
        body: `Your form "${formName}" has been submitted successfully.\n\nSubmitted data:\n${JSON.stringify(formData, null, 2)}`,
        html: false,
        metadata: { formName, userId },
      });
    }
  }

  /**
   * Handle form validation events
   */
  private async handleFormValidation(event: any): Promise<void> {
    const { formName, validationErrors, userId } = event.data;

    if (validationErrors && validationErrors.length > 0) {
      await this.createNotification({
        type: 'warning',
        title: 'Form Validation Issues',
        message: `Your ${formName || 'form'} has ${validationErrors.length} validation issue(s).`,
        userId,
        metadata: {
          formName,
          validationErrors,
        },
      });
    }
  }

  /**
   * Handle form error events
   */
  private async handleFormError(event: any): Promise<void> {
    const { formName, error, userId } = event.data;

    await this.createNotification({
      type: 'error',
      title: 'Form Submission Failed',
      message: `Your ${formName || 'form'} could not be submitted: ${error}`,
      userId,
      metadata: {
        formName,
        error,
      },
    });
  }

  /**
   * Handle user registration events
   */
  private async handleUserRegistration(event: any): Promise<void> {
    const { userId, email, name } = event.data;

    // Create welcome notification
    await this.createNotification({
      type: 'success',
      title: 'Welcome!',
      message: `Welcome to Config App Generator, ${name || 'User'}! Your account has been created successfully.`,
      userId,
      metadata: {
        registrationDate: new Date().toISOString(),
      },
    });

    // Send welcome email
    await this.sendEmail({
      to: email || `${userId}@example.com`,
      subject: 'Welcome to Config App Generator',
      body: `Welcome to Config App Generator!\n\nYour account has been created successfully.\n\nBest regards,\nThe Config App Generator Team`,
      html: false,
      metadata: { userId, type: 'welcome' },
    });
  }

  /**
   * Handle data import events
   */
  private async handleDataImport(event: any): Promise<void> {
    const { fileName, totalRows, importedRows, failedRows, userId } = event.data;

    const type = failedRows > 0 ? 'warning' : 'success';
    const title = failedRows > 0 ? 'Import Completed with Issues' : 'Import Completed Successfully';
    
    await this.createNotification({
      type,
      title,
      message: `CSV import from "${fileName}" completed. ${importedRows} of ${totalRows} rows imported successfully.${failedRows > 0 ? ` ${failedRows} rows failed.` : ''}`,
      userId,
      metadata: {
        fileName,
        totalRows,
        importedRows,
        failedRows,
        completedAt: new Date().toISOString(),
      },
    });
  }

  /**
   * Get user preferences
   */
  private getUserPreferences(userId?: string): NotificationPreferences | undefined {
    if (!userId) return undefined;
    return this.preferences.get(userId);
  }

  /**
   * Update user preferences
   */
  updateUserPreferences(userId: string, preferences: NotificationPreferences): void {
    this.preferences.set(userId, preferences);
    logger.info('User preferences updated', { userId, preferences });
  }

  /**
   * Get email queue
   */
  getEmailQueue(): EmailNotification[] {
    return [...this.emailQueue];
  }

  /**
   * Clear notifications for a user
   */
  async clearUserNotifications(userId: string): Promise<void> {
    const userNotifications = Array.from(this.notifications.entries())
      .filter(([_, notification]) => notification.userId === userId);

    userNotifications.forEach(([id]) => {
      this.notifications.delete(id);
    });

    logger.info('User notifications cleared', { userId, count: userNotifications.length });
  }

  /**
   * Generate unique notification ID
   */
  private generateNotificationId(): string {
    return `notif_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Generate unique email ID
   */
  private generateEmailId(): string {
    return `email_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Get notification statistics
   */
  getStatistics(): {
    totalNotifications: number;
    notificationsByType: Record<NotificationType, number>;
    totalEmails: number;
    sentEmails: number;
    failedEmails: number;
  } {
    const notifications = Array.from(this.notifications.values());
    const notificationsByType = notifications.reduce((acc, notification) => {
      acc[notification.type] = (acc[notification.type] || 0) + 1;
      return acc;
    }, {} as Record<NotificationType, number>);

    const sentEmails = this.emailQueue.filter(email => email.sent).length;
    const failedEmails = this.emailQueue.filter(email => !email.sent && email.error).length;

    return {
      totalNotifications: notifications.length,
      notificationsByType,
      totalEmails: this.emailQueue.length,
      sentEmails,
      failedEmails,
    };
  }
}

// Export singleton instance getter
export const getNotificationService = NotificationService.getInstance;
