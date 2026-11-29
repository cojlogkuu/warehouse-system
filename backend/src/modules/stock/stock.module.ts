import { Module } from '@nestjs/common'
import { StockEventPublisher } from './events/stock-event-publisher'
import { StockController } from './stock.controller'
import { StockService } from './stock.service'
import { StockLedgerService } from './stock-ledger.service'
import { StockLevelService } from './stock-level.service'
import { StockLevelsRepository } from './stock-levels.repository'
import { StockMovementsRepository } from './stock-movements.repository'

/**
 * Stock ledger, cached stock levels and the stock change events. Depends on no other feature
 * module.
 */
@Module({
  controllers: [StockController],
  providers: [
    StockService,
    StockLedgerService,
    StockLevelService,
    StockMovementsRepository,
    StockLevelsRepository,
    StockEventPublisher,
  ],
  exports: [StockLedgerService, StockLevelService, StockEventPublisher],
})
export class StockModule {}
