import { z } from 'zod';

// Notification types
export const NotificationTypeSchema = z.enum([
  'success',
  'error',
  'warning',
  'info',
  'form_submission',
  'email_sent',
]);

export type NotificationType = z.infer<typeof NotificationTypeSchema>;

// Notification schema
export const NotificationSchema = z.object({
  id: z.string(),
  type: NotificationTypeSchema,
  title: z.string(),
  message: z.string(),
  timestamp: z.string(),
  duration: z.number().optional().default(5000),
  persistent: z.boolean().optional().default(false),
  actions: z.array(z.object({
    label: z.string(),
    action: z.string(),
    primary: z.boolean().optional().default(false),
  })).optional().default([]),
  metadata: z.record(z.any()).optional(),
  userId: z.string().optional(),
  read: z.boolean().optional().default(false),
});

export type Notification = z.infer<typeof NotificationSchema>;

// Event types
export const EventTypeSchema = z.enum([
  'form_submitted',
  'form_validated',
  'form_error',
  'user_registered',
  'user_logged_in',
  'user_logged_out',
  'data_imported',
  'data_exported',
  'config_updated',
  'error_occurred',
]);

export type EventType = z.infer<typeof EventTypeSchema>;

// Event schema
export const EventSchema = z.object({
  id: z.string(),
  type: EventTypeSchema,
  timestamp: z.string(),
  source: z.string(),
  data: z.record(z.any()),
  userId: z.string().optional(),
  metadata: z.record(z.any()).optional(),
});

export type Event = z.infer<typeof EventSchema>;

// Toast position
export const ToastPositionSchema = z.enum([
  'top-left',
  'top-right',
  'top-center',
  'bottom-left',
  'bottom-right',
  'bottom-center',
]);

export type ToastPosition = z.infer<typeof ToastPositionSchema>;

// Toast configuration
export const ToastConfigSchema = z.object({
  position: ToastPositionSchema.optional().default('top-right'),
  maxToasts: z.number().optional().default(5),
  duration: z.number().optional().default(5000),
  showProgress: z.boolean().optional().default(true),
  pauseOnHover: z.boolean().optional().default(true),
  closeOnClick: z.boolean().optional().default(false),
});

export type ToastConfig = z.infer<typeof ToastConfigSchema>;

// Email notification schema
export const EmailNotificationSchema = z.object({
  id: z.string(),
  to: z.string(),
  subject: z.string(),
  body: z.string(),
  html: z.boolean().optional().default(false),
  from: z.string().optional(),
  cc: z.array(z.string()).optional(),
  bcc: z.array(z.string()).optional(),
  attachments: z.array(z.object({
    filename: z.string(),
    content: z.string(),
    contentType: z.string(),
  })).optional(),
  metadata: z.record(z.any()).optional(),
  sent: z.boolean().optional().default(false),
  sentAt: z.string().optional(),
  error: z.string().optional(),
});

export type EmailNotification = z.infer<typeof EmailNotificationSchema>;

// Notification preferences
export const NotificationPreferencesSchema = z.object({
  emailNotifications: z.boolean().optional().default(true),
  toastNotifications: z.boolean().optional().default(true),
  formSubmissionNotifications: z.boolean().optional().default(true),
  errorNotifications: z.boolean().optional().default(true),
  successNotifications: z.boolean().optional().default(true),
  warningNotifications: z.boolean().optional().default(true),
  infoNotifications: z.boolean().optional().default(true),
  quietHours: z.object({
    enabled: z.boolean().optional().default(false),
    start: z.string().optional(),
    end: z.string().optional(),
  }).optional(),
});

export type NotificationPreferences = z.infer<typeof NotificationPreferencesSchema>;

// Event handler interface
export interface EventHandler {
  (event: Event): Promise<void> | void;
}

// Notification service interface
export interface NotificationService {
  createNotification(notification: Omit<Notification, 'id' | 'timestamp'>): Promise<Notification>;
  getNotifications(userId?: string): Promise<Notification[]>;
  markAsRead(notificationId: string): Promise<void>;
  deleteNotification(notificationId: string): Promise<void>;
  sendEmail(email: Omit<EmailNotification, 'id' | 'sent' | 'sentAt'>): Promise<EmailNotification>;
}

// Event bus interface
export interface EventBus {
  emit(event: Event): void;
  on(eventType: EventType, handler: EventHandler): void;
  off(eventType: EventType, handler: EventHandler): void;
  once(eventType: EventType, handler: EventHandler): void;
}

// Toast context interface
export interface ToastContext {
  toasts: Notification[];
  addToast: (notification: Omit<Notification, 'id' | 'timestamp'>) => void;
  removeToast: (id: string) => void;
  clearToasts: () => void;
  config: ToastConfig;
  updateConfig: (config: Partial<ToastConfig>) => void;
}
