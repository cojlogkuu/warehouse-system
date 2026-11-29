import { Module } from '@nestjs/common'
import { SettingsModule } from '../settings/settings.module'
import { StockModule } from '../stock/stock.module'
import { MovementDynamicsReportService } from './movement-dynamics-report.service'
import { ReportsController } from './reports.controller'
import { StockOnDateReportService } from './stock-on-date-report.service'
import { FifoValuationStrategy } from './valuation/fifo-valuation.strategy'
import { LastPurchasePriceValuationStrategy } from './valuation/last-purchase-price-valuation.strategy'
import { StockValuationService } from './valuation/stock-valuation.service'
import { ValuationStrategyResolver } from './valuation/valuation-strategy-resolver'
import { WeightedAverageValuationStrategy } from './valuation/weighted-average-valuation.strategy'

/**
 * Reports from the stock ledger: stock on a date, movement dynamics and the financial valuation
 * with its interchangeable methods.
 */
@Module({
  imports: [StockModule, SettingsModule],
  controllers: [ReportsController],
  providers: [
    StockOnDateReportService,
    MovementDynamicsReportService,
    StockValuationService,
    ValuationStrategyResolver,
    FifoValuationStrategy,
    WeightedAverageValuationStrategy,
    LastPurchasePriceValuationStrategy,
  ],
})
export class ReportsModule {}
