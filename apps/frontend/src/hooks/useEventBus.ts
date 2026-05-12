'use client';

import { useEffect, useCallback } from 'react';
import { Event, EventType, EventHandler } from '@config-app-generator/shared';

// Mock event bus for frontend (in production, this would connect to backend)
class FrontendEventBus {
  private handlers: Map<EventType, EventHandler[]> = new Map();
  private history: Event[] = [];

  emit(event: Event): void {
    this.history.push(event);
    
    const handlers = this.handlers.get(event.type) || [];
    handlers.forEach(handler => {
      try {
        Promise.resolve(handler(event)).catch(error => {
          console.error(`Error in event handler for ${event.type}:`, error);
        });
      } catch (error) {
        console.error(`Error in event handler for ${event.type}:`, error);
      }
    });
  }

  on(eventType: EventType, handler: EventHandler): void {
    if (!this.handlers.has(eventType)) {
      this.handlers.set(eventType, []);
    }
    this.handlers.get(eventType)!.push(handler);
  }

  off(eventType: EventType, handler: EventHandler): void {
    const handlers = this.handlers.get(eventType);
    if (handlers) {
      const index = handlers.indexOf(handler);
      if (index > -1) {
        handlers.splice(index, 1);
      }
    }
  }

  createEvent(type: EventType, data: Record<string, any>, source: string = 'frontend', userId?: string): Event {
    return {
      id: `event_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      type,
      timestamp: new Date().toISOString(),
      source,
      data,
      userId,
    };
  }
}

// Global event bus instance
const eventBus = new FrontendEventBus();

export const useEventBus = () => {
  const emit = useCallback((event: Event) => {
    eventBus.emit(event);
  }, []);

  const on = useCallback((eventType: EventType, handler: EventHandler) => {
    eventBus.on(eventType, handler);
    
    // Return cleanup function
    return () => {
      eventBus.off(eventType, handler);
    };
  }, []);

  const createEvent = useCallback((type: EventType, data: Record<string, any>, source?: string, userId?: string) => {
    return eventBus.createEvent(type, data, source, userId);
  }, []);

  return {
    emit,
    on,
    createEvent,
  };
};

// Hook for form submission events
export const useFormSubmissionEvents = (userId?: string) => {
  const { emit, createEvent } = useEventBus();

  const triggerFormSubmission = useCallback((formName: string, formData: Record<string, any>) => {
    const event = createEvent('form_submitted', { formName, formData }, 'form-submission', userId);
    emit(event);
  }, [emit, createEvent, userId]);

  const triggerFormValidation = useCallback((formName: string, validationErrors: string[]) => {
    const event = createEvent('form_validated', { formName, validationErrors }, 'form-validation', userId);
    emit(event);
  }, [emit, createEvent, userId]);

  const triggerFormError = useCallback((formName: string, error: string) => {
    const event = createEvent('form_error', { formName, error }, 'form-error', userId);
    emit(event);
  }, [emit, createEvent, userId]);

  return {
    triggerFormSubmission,
    triggerFormValidation,
    triggerFormError,
  };
};

export { eventBus };
