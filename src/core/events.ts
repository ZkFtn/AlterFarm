import type { DomainEvent } from './types';

type EventOfType<T extends DomainEvent['type']> = Extract<DomainEvent, { type: T }>;
type Handler<T extends DomainEvent['type']> = (event: EventOfType<T>) => void;

export class EventBus {
  private readonly listeners = new Map<string, Set<(event: DomainEvent) => void>>();

  public on<T extends DomainEvent['type']>(type: T, handler: Handler<T>): () => void {
    let set = this.listeners.get(type);
    if (!set) {
      set = new Set();
      this.listeners.set(type, set);
    }
    const wrapped = handler as (event: DomainEvent) => void;
    set.add(wrapped);
    return () => {
      set?.delete(wrapped);
    };
  }

  public emit<T extends DomainEvent>(event: T): void {
    const set = this.listeners.get(event.type);
    if (!set) {
      return;
    }
    for (const listener of set) {
      listener(event);
    }
  }

  public clear(): void {
    this.listeners.clear();
  }
}
