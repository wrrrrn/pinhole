export type EventCallback<T> = (payload: T) => void;
export type EventName<T> = string & { __payloadType?: T }; // Nominal typing for better type safety

export interface IEventBus {
  emit<T>(eventName: EventName<T>, payload?: T): void;
  on<T>(eventName: EventName<T>, callback: EventCallback<T>): () => void; // Returns unsubscribe function
  off<T>(eventName: EventName<T>, callback: EventCallback<T>): void;
  once<T>(eventName: EventName<T>, callback: EventCallback<T>): () => void; // Returns unsubscribe function
  removeAllListeners<T>(eventName?: EventName<T>): void;
}
