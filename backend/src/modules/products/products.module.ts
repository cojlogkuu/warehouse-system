import { Module } from '@nestjs/common'
import { CounterpartiesModule } from '../counterparties/counterparties.module'
import { StockModule } from '../stock/stock.module'
import { ProductsController } from './products.controller'
import { ProductsRepository } from './products.repository'
import { ProductsService } from './products.service'

/**
 * Product catalog.
 */
@Module({
  imports: [CounterpartiesModule, StockModule],
  controllers: [ProductsController],
  providers: [ProductsService, ProductsRepository],
})
export class ProductsModule {}
