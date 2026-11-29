import { Injectable, Logger } from '@nestjs/common'
import type { StockChangedEvent, StockObserver } from './stock-observer'

/**
 * Subject of the Observer pattern: tells every subscribed observer about committed stock
 * changes. The producers of the changes (documents, products) do not know who reacts.
 */
@Injectable()
export class StockEventPublisher {
  private readonly logger = new Logger(StockEventPublisher.name)
  private readonly observers = new Set<StockObserver>()

  /**
   * Adds an observer; adding it twice has no effect.
   *
   * @param observer - Observer to notify from now on.
   */
  subscribe(observer: StockObserver): void {
    this.observers.add(observer)
  }

  /**
   * Removes an observer.
   *
   * @param observer - Observer to notify no longer.
   */
  unsubscribe(observer: StockObserver): void {
    this.observers.delete(observer)
  }

  /**
   * Notifies every observer of every event, one after another. The changes are already
   * committed, so a failing observer must not fail the request: its error is logged with the
   * product and the document, and the remaining observers still run.
   *
   * @param events - Committed changes, one per product.
   * @returns A promise that resolves once all observers have run.
   */
  async publish(events: StockChangedEvent[]): Promise<void> {
    for (const event of events) {
      for (const observer of this.observers) {
        try {
          await observer.onStockChanged(event)
        } catch (error) {
          this.logger.error(
            `${observer.constructor.name} failed for product ${event.productId} ` +
              `(document ${event.documentId ?? 'none'})`,
            error instanceof Error ? error.stack : undefined,
          )
        }
      }
    }
  }
}
