import { Injectable, type OnModuleInit } from '@nestjs/common'
import { SettingsService } from '../../settings/settings.service'
import { StockEventPublisher } from '../../stock/events/stock-event-publisher'
import type { StockChangedEvent, StockObserver } from '../../stock/events/stock-observer'
import { isLowStock } from '../../stock/stock-level.service'
import { NotificationsService } from '../notifications.service'

/**
 * Concrete observer: raises a low-stock alert when a change leaves the stock at or below the
 * threshold of the product, unless alerts are switched off in the settings.
 */
@Injectable()
export class LowStockObserver implements StockObserver, OnModuleInit {
  /**
   * Creates the observer.
   *
   * @param publisher - Subject to subscribe to.
   * @param notifications - Creates the alert.
   * @param settings - Tells whether alerts are enabled.
   */
  constructor(
    private readonly publisher: StockEventPublisher,
    private readonly notifications: NotificationsService,
    private readonly settings: SettingsService,
  ) {}

  /**
   * Subscribes to the stock changes when the application starts.
   */
  onModuleInit(): void {
    this.publisher.subscribe(this)
  }

  /**
   * Raises an alert if the stock is low after the change.
   *
   * @param event - The committed change.
   * @returns A promise that resolves once the alert decision is made.
   */
  async onStockChanged(event: StockChangedEvent): Promise<void> {
    if (!isLowStock(event.newQuantity, event.minStockLevel)) {
      return
    }
    if (!(await this.settings.areAlertsEnabled())) {
      return
    }
    await this.notifications.raiseLowStock(event)
  }
}
