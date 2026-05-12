import { Event, EventType, EventHandler } from '../types/notifications';

export class EventBusService {
  private static instance: EventBusService;
  private handlers: Map<EventType, EventHandler[]> = new Map();
  private history: Event[] = [];
  private maxHistorySize: number = 1000;

  private constructor() {}

  /**
   * Get singleton instance
   */
  static getInstance(): EventBusService {
    if (!EventBusService.instance) {
      EventBusService.instance = new EventBusService();
    }
    return EventBusService.instance;
  }

  /**
   * Emit an event
   */
  emit(event: Event): void {
    // Add to history
    this.addToHistory(event);

    // Get handlers for this event type
    const handlers = this.handlers.get(event.type) || [];

    // Execute all handlers asynchronously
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

  /**
   * Register an event handler
   */
  on(eventType: EventType, handler: EventHandler): void {
    if (!this.handlers.has(eventType)) {
      this.handlers.set(eventType, []);
    }
    this.handlers.get(eventType)!.push(handler);
  }

  /**
   * Remove an event handler
   */
  off(eventType: EventType, handler: EventHandler): void {
    const handlers = this.handlers.get(eventType);
    if (handlers) {
      const index = handlers.indexOf(handler);
      if (index > -1) {
        handlers.splice(index, 1);
      }
    }
  }

  /**
   * Register a one-time event handler
   */
  once(eventType: EventType, handler: EventHandler): void {
    const onceHandler: EventHandler = (event) => {
      handler(event);
      this.off(eventType, onceHandler);
    };
    this.on(eventType, onceHandler);
  }

  /**
   * Get event history
   */
  getHistory(eventType?: EventType, limit?: number): Event[] {
    let history = this.history;

    if (eventType) {
      history = history.filter(event => event.type === eventType);
    }

    if (limit) {
      history = history.slice(-limit);
    }

    return [...history];
  }

  /**
   * Clear event history
   */
  clearHistory(): void {
    this.history = [];
  }

  /**
   * Get handler count for an event type
   */
  getHandlerCount(eventType: EventType): number {
    return this.handlers.get(eventType)?.length || 0;
  }

  /**
   * Get all registered event types
   */
  getRegisteredEventTypes(): EventType[] {
    return Array.from(this.handlers.keys());
  }

  /**
   * Add event to history with size limit
   */
  private addToHistory(event: Event): void {
    this.history.push(event);

    // Maintain history size limit
    if (this.history.length > this.maxHistorySize) {
      this.history = this.history.slice(-this.maxHistorySize);
    }
  }

  /**
   * Create a new event
   */
  createEvent(type: EventType, data: Record<string, any>, source: string = 'unknown', userId?: string): Event {
    return {
      id: this.generateEventId(),
      type,
      timestamp: new Date().toISOString(),
      source,
      data,
      userId,
      metadata: {},
    };
  }

  /**
   * Generate unique event ID
   */
  private generateEventId(): string {
    return `event_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Set history size limit
   */
  setMaxHistorySize(size: number): void {
    this.maxHistorySize = size;
    
    // Trim history if necessary
    if (this.history.length > size) {
      this.history = this.history.slice(-size);
    }
  }
}

// Export singleton instance getter
export const getEventBus = EventBusService.getInstance;
