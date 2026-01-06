/**
 * @file A simple, typed event bus for decoupled communication.
 */

/**
 * A nominal type for event names, allowing association of a payload type T.
 * This helps ensure that emitters and listeners agree on the event payload structure.
 */
export type EventName<T = void> = string & { __payloadType?: T };

/**
 * Defines the shape of a callback function for an event with a specific payload type.
 */
export type EventCallback<T = any> = (payload: T) => void;

/**
 * Interface for event bus methods.
 */
export interface IEventBus {
  on<T>(eventName: EventName<T>, callback: EventCallback<T>): void;
  off<T>(eventName: EventName<T>, callback: EventCallback<T>): void;
  emit<T>(eventName: EventName<T>, payload: T): void;
  once<T>(eventName: EventName<T>, callback: EventCallback<T>): void;
  removeAllListeners(eventName?: EventName<any>): void;
}

/**
 * Manages event subscriptions and emissions in a type-safe manner.
 */
export class EventBus implements IEventBus {
  // Using string for the map key as EventName<T> is still fundamentally a string,
  // but callbacks will be cast/checked appropriately.
  private listeners: Map<string, Set<EventCallback<any>>>;

  constructor() {
    this.listeners = new Map<string, Set<EventCallback<any>>>();
    console.log('[EventBus] Initialized'); 
  }

  /**
   * Subscribes a callback function to a specific event.
   * @template T The type of the payload for this event.
   * @param {EventName<T>} eventName - The name of the event to subscribe to.
   * @param {EventCallback<T>} callback - The function to call when the event is emitted.
   */
  public on<T>(eventName: EventName<T>, callback: EventCallback<T>): void {
    const eventKey = eventName as string;
    if (!this.listeners.has(eventKey)) {
      this.listeners.set(eventKey, new Set<EventCallback<any>>());
    }
    // Add the callback, casting to EventCallback<any> for storage but retaining type safety at call site.
    this.listeners.get(eventKey)!.add(callback as EventCallback<any>);
    console.log(`[EventBus] Listener added for: ${eventKey}`); 
  }

  /**
   * Unsubscribes a callback function from a specific event.
   * @template T The type of the payload for this event.
   * @param {EventName<T>} eventName - The name of the event to unsubscribe from.
   * @param {EventCallback<T>} callback - The callback function to remove.
   */
  public off<T>(eventName: EventName<T>, callback: EventCallback<T>): void {
    const eventKey = eventName as string;
    const eventListeners = this.listeners.get(eventKey);
    if (eventListeners) {
      eventListeners.delete(callback as EventCallback<any>);
      console.log(`[EventBus] Listener removed for: ${eventKey}`); 
      if (eventListeners.size === 0) {
        this.listeners.delete(eventKey);
        console.log(`[EventBus] All listeners removed for: ${eventKey}, deleting entry.`); 
      }
    }
  }

  /**
   * Emits an event, calling all subscribed callbacks with the provided data.
   * @template T The type of the payload for this event.
   * @param {EventName<T>} eventName - The name of the event to emit.
   * @param {T} payload - The data to pass to the event callbacks.
   */
  public emit<T>(eventName: EventName<T>, payload: T): void {
    const eventKey = eventName as string;
    const callbacks = this.listeners.get(eventKey);
    if (callbacks && callbacks.size > 0) {
      console.log(`[EventBus] Emitting: ${eventKey} to ${callbacks.size} listeners`); 
      callbacks.forEach(callback => {
        try {
          // The callback was stored as EventCallback<any>, but it's actually EventCallback<T>
          // because it was added via the typed `on` method.
          (callback as EventCallback<T>)(payload);
        } catch (error) {
          console.error(`[EventBus] Error in callback for event "${eventKey}":`, error);
        }
      });
    } else {
      console.log(`[EventBus] No listeners for event: ${eventKey}`); 
    }
  }

  /**
   * Subscribes a callback function to a specific event, but only triggers once.
   * @template T The type of the payload for this event.
   * @param {EventName<T>} eventName - The name of the event to subscribe to.
   * @param {EventCallback<T>} callback - The function to call when the event is emitted.
   */
  public once<T>(eventName: EventName<T>, callback: EventCallback<T>): void {
    const onceCallback = (payload: T) => {
      this.off(eventName, onceCallback as EventCallback<T>); // Cast for off method
      callback(payload);
    };
    this.on(eventName, onceCallback as EventCallback<T>); // Cast for on method
  }

  /**
   * Removes all listeners for a specific event, or all listeners if no event name is provided.
   * @param {EventName<any>} [eventName] - The name of the event to clear listeners for.
   */
  public removeAllListeners(eventName?: EventName<any>): void {
    if (eventName) {
      const eventKey = eventName as string;
      this.listeners.delete(eventKey);
      console.log(`[EventBus] All listeners removed for: ${eventKey}`); 
    } else {
      this.listeners.clear();
      console.log('[EventBus] All listeners removed from all events.'); 
    }
  }
}

// For a global singleton instance, you might export something like:
// export const globalEventBus = new EventBus();
// However, the plan asks for a reusable class.
