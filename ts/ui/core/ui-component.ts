import { EventBus, EventName, EventCallback } from '../../utils/event-bus.js';

/**
 * @interface IUIComponentElements
 * A base interface for storing references to DOM elements within a UI component.
 * Subclasses should extend this to define their specific elements.
 */
export interface IUIComponentElements {}

/**
 * @abstract
 * @class UIComponent
 * A base class for all UI components, providing common structure and utilities.
 * It handles initialization, DOM element querying, event binding, rendering, and cleanup.
 */
export abstract class UIComponent<T extends IUIComponentElements = IUIComponentElements> {
  protected elements: T = {} as T;
  private eventSubscriptions: Array<{ eventName: EventName<any>; handler: EventCallback<any> }> = [];

  /**
   * Creates an instance of UIComponent.
   * @param {HTMLElement} rootElement - The root HTML element for this component.
   * @param {EventBus} eventBus - The application's event bus for communication.
   */
  constructor(
    protected readonly rootElement: HTMLElement,
    protected readonly eventBus: EventBus
  ) {}

  /**
   * Initializes the component by querying elements, binding event listeners, and performing an initial render.
   * This method should typically be called after the component is instantiated.
   */
  public initialize(): void {
    console.log(`[UIComponent] Initializing component: ${this.constructor.name}, Root:`, this.rootElement);
    console.log(`[UIComponent] Calling _queryElements for ${this.constructor.name}`);
    this._queryElements();
    console.log(`[UIComponent] Calling _bindInternalEventListeners for ${this.constructor.name}`);
    this._bindInternalEventListeners();
    console.log(`[UIComponent] Calling _bindAppEventListeners for ${this.constructor.name}`);
    this._bindAppEventListeners();
    console.log(`[UIComponent] Calling _render for ${this.constructor.name}`);
    this._render();
  }

  /**
   * Queries the DOM for necessary elements and stores references in `this.elements`.
   * To be implemented by subclasses.
   * @protected
   * @abstract
   */
  protected abstract _queryElements(): void;

  /**
   * Binds event listeners to internal DOM elements of the component.
   * To be implemented by subclasses.
   * @protected
   * @abstract
   */
  protected abstract _bindInternalEventListeners(): void;

  /**
   * Subscribes to application-wide events from the EventBus.
   * To be implemented by subclasses.
   * @protected
   * @abstract
   */
  protected abstract _bindAppEventListeners(): void;

  /**
   * Renders or updates the component's UI based on its current state.
   * To be implemented by subclasses.
   * @protected
   * @abstract
   */
  protected abstract _render(): void;

  /**
   * Cleans up the component by removing all event bus subscriptions and any other resources.
   */
  public destroy(): void {
    this.removeAllSubscriptions();
    // Subclasses can override this to add more specific cleanup logic,
    // like removing DOM event listeners, but should call super.destroy().
  }

  /**
   * Subscribes to an event on the event bus and stores the subscription for later cleanup.
   * @param {EventName<EData>} eventName - The name of the event to subscribe to.
   * @param {EventCallback<EData>} handler - The handler function for the event.
   * @template EData - The type of data associated with the event.
   * @protected
   */
  protected subscribe<EData>(eventName: EventName<EData>, handler: EventCallback<EData>): void {
    this.eventBus.on(eventName, handler);
    this.eventSubscriptions.push({ eventName, handler: handler as EventCallback<any> }); // Cast handler for storage
  }

  /**
   * Unsubscribes a specific handler from an event on the event bus.
   * @param {EventName<EData>} eventName - The name of the event to unsubscribe from.
   * @param {EventCallback<EData>} handler - The handler function to remove.
   * @template EData - The type of data associated with the event.
   * @protected
   */
  protected unsubscribe<EData>(eventName: EventName<EData>, handler: EventCallback<EData>): void {
    this.eventBus.off(eventName, handler);
    this.eventSubscriptions = this.eventSubscriptions.filter(
      sub => !(sub.eventName === eventName && sub.handler === (handler as EventCallback<any>)) // Cast handler for comparison
    );
  }

  /**
   * Removes all subscriptions made by this component from the event bus.
   * @protected
   */
  protected removeAllSubscriptions(): void {
    this.eventSubscriptions.forEach(({ eventName, handler }) => {
      this.eventBus.off(eventName, handler);
    });
    this.eventSubscriptions = [];
  }

  /**
   * Helper method to query a single element within the component's root element.
   * @param {string} selector - The CSS selector for the element.
   * @returns {E | null} The found element or null.
   * @template E - The type of the HTML element.
   * @protected
   */
  protected querySelector<E extends Element>(selector: string): E | null {
    return this.rootElement.querySelector<E>(selector);
  }

  /**
   * Helper method to query multiple elements within the component's root element.
   * @param {string} selector - The CSS selector for the elements.
   * @returns {NodeListOf<E>} A NodeListOf the found elements.
   * @template E - The type of the HTML element.
   * @protected
   */
  protected querySelectorAll<E extends Element>(selector: string): NodeListOf<E> {
    return this.rootElement.querySelectorAll<E>(selector);
  }
}
