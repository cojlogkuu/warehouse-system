import { Module } from '@nestjs/common'
import { SettingsModule } from '../settings/settings.module'
import { StockModule } from '../stock/stock.module'
import { NotificationsController } from './notifications.controller'
import { NotificationsRepository } from './notifications.repository'
import { NotificationsService } from './notifications.service'
import { LowStockObserver } from './observers/low-stock.observer'
import { StockRestoredObserver } from './observers/stock-restored.observer'

/**
 * In-app low-stock notifications. The observers subscribe to the stock events when the
 * application starts.
 */
@Module({
  imports: [StockModule, SettingsModule],
  controllers: [NotificationsController],
  providers: [
    NotificationsService,
    NotificationsRepository,
    LowStockObserver,
    StockRestoredObserver,
  ],
})
export class NotificationsModule {}
