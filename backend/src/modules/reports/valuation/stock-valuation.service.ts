import { Injectable } from '@nestjs/common'
import {
  assertNotFuture,
  currentCalendarDate,
  startOfNextDay,
} from '../../../common/calendar-dates'
import { toMoney } from '../../../common/validators'
import { Prisma } from '../../../generated/prisma/client'
import { SettingsService } from '../../settings/settings.service'
import { StockLedgerService } from '../../stock/stock-ledger.service'
import { type ValuationQueryDto, ValuationReportDto, ValuationRowDto } from '../reports.dto'
import type { ProductValuation } from './valuation-strategy'
import { ValuationStrategyResolver } from './valuation-strategy-resolver'

/** Valuation of a product without ledger entries up to the date. */
const EMPTY_VALUATION: ProductValuation = {
  quantity: new Prisma.Decimal(0),
  unitCost: new Prisma.Decimal(0),
  totalValue: new Prisma.Decimal(0),
}

/**
 * Context of the Strategy pattern: values the stock on a date with the valuation method that is
 * asked for, or the default of the settings. It reads the ledger once and hands each product's
 * entries to the strategy; it never knows how a method computes the cost.
 */
@Injectable()
export class StockValuationService {
  /**
   * Creates the service.
   *
   * @param strategies - Finds the strategy of a method.
   * @param ledger - The stock ledger.
   * @param settings - Provides the default valuation method.
   */
  constructor(
    private readonly strategies: ValuationStrategyResolver,
    private readonly ledger: StockLedgerService,
    private readonly settings: SettingsService,
  ) {}

  /**
   * Values the stock of the matching products at the end of a day. The total covers all
   * matching products; the rows are one page.
   *
   * @param query - Date, method, filters and page.
   * @returns The valuation.
   * @throws BadRequestException if the date is in the future.
   */
  async valuate(query: ValuationQueryDto): Promise<ValuationReportDto> {
    const date = query.date ?? currentCalendarDate()
    assertNotFuture(date, 'date')
    const method = query.method ?? (await this.settings.getDefaultValuation())
    const strategy = this.strategies.resolve(method)
    const filter = query.toLedgerFilter(startOfNextDay(date))
    const [[products, total], entriesByProduct] = await Promise.all([
      this.ledger.listLedgerProducts(filter, query),
      this.ledger.getEntriesByProduct(filter),
    ])
    const valuations = new Map<string, ProductValuation>()
    let totalValue = new Prisma.Decimal(0)
    for (const [productId, entries] of entriesByProduct) {
      const valuation = strategy.valuate(entries)
      valuations.set(productId, valuation)
      totalValue = totalValue.plus(valuation.totalValue.toDecimalPlaces(2))
    }
    return Object.assign(new ValuationReportDto(), {
      date,
      method,
      totalValue: toMoney(totalValue),
      items: products.map((product) =>
        ValuationRowDto.fromValuation(product, valuations.get(product.id) ?? EMPTY_VALUATION),
      ),
      total,
      page: query.page,
      pageSize: query.pageSize,
    })
  }
}
