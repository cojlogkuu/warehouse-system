import { Injectable, type OnModuleInit } from '@nestjs/common'
import { StockEventPublisher } from '../../stock/events/stock-event-publisher'
import type { StockChangedEvent, StockObserver } from '../../stock/events/stock-observer'
import { isLowStock } from '../../stock/stock-level.service'
import { NotificationsService } from '../notifications.service'

/**
 * Concrete observer: resolves the open low-stock alert of a product when a change leaves its
 * stock above the threshold, or removes the threshold. Closing an alert does not depend on the
 * alerts setting.
 */
@Injectable()
export class StockRestoredObserver implements StockObserver, OnModuleInit {
  /**
   * Creates the observer.
   *
   * @param publisher - Subject to subscribe to.
   * @param notifications - Resolves the alert.
   */
  constructor(
    private readonly publisher: StockEventPublisher,
    private readonly notifications: NotificationsService,
  ) {}

  /**
   * Subscribes to the stock changes when the application starts.
   */
  onModuleInit(): void {
    this.publisher.subscribe(this)
  }

  /**
   * Resolves the open alert if the stock is no longer low after the change.
   *
   * @param event - The committed change.
   * @returns A promise that resolves once the alert decision is made.
   */
  async onStockChanged(event: StockChangedEvent): Promise<void> {
    if (isLowStock(event.newQuantity, event.minStockLevel)) {
      return
    }
    await this.notifications.resolveForProduct(event.productId, event.occurredAt)
  }
}
