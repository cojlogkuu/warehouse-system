import { Injectable } from '@nestjs/common'
import { assertNotFuture, currentCalendarDate, startOfNextDay } from '../../common/calendar-dates'
import type { Prisma } from '../../generated/prisma/client'
import { StockLedgerService } from '../stock/stock-ledger.service'
import {
  formatReportQuantity,
  ReportProductDto,
  type StockOnDateQueryDto,
  StockOnDateReportDto,
  StockOnDateRowDto,
} from './reports.dto'

/**
 * Report of the quantities on hand at the end of a calendar day, computed from the ledger.
 */
@Injectable()
export class StockOnDateReportService {
  /**
   * Creates the service.
   *
   * @param ledger - The stock ledger.
   */
  constructor(private readonly ledger: StockLedgerService) {}

  /**
   * Builds one page of the stock on a date: one products query and one aggregate of the ledger.
   *
   * @param query - Date, filters and page.
   * @returns The quantity of each product of the page at the end of the date.
   * @throws BadRequestException if the date is in the future.
   */
  async generate(query: StockOnDateQueryDto): Promise<StockOnDateReportDto> {
    const date = query.date ?? currentCalendarDate()
    assertNotFuture(date, 'date')
    const endOfDate = startOfNextDay(date)
    const [products, total] = await this.ledger.listLedgerProducts(
      query.toLedgerFilter(endOfDate),
      query,
    )
    const quantities =
      products.length > 0
        ? await this.ledger.quantitiesAsOf(endOfDate, {
            productIds: products.map((product) => product.id),
          })
        : new Map<string, Prisma.Decimal>()
    return Object.assign(new StockOnDateReportDto(), {
      date,
      items: products.map((product) =>
        Object.assign(new StockOnDateRowDto(), {
          product: ReportProductDto.fromRecord(product),
          quantity: formatReportQuantity(quantities.get(product.id)),
        }),
      ),
      total,
      page: query.page,
      pageSize: query.pageSize,
    })
  }
}
