import { Injectable } from '@nestjs/common'
import {
  assertDateRange,
  assertNotFuture,
  startOfLocalDay,
  startOfNextDay,
} from '../../common/calendar-dates'
import { toQuantity } from '../../common/validators'
import { Prisma } from '../../generated/prisma/client'
import { MovementType } from '../../generated/prisma/enums'
import type { LevelWithRelations } from '../stock/stock.dto'
import { StockLedgerService } from '../stock/stock-ledger.service'
import type { LedgerEntry } from '../stock/stock.types'
import { splitReportPeriods } from './report-periods'
import {
  type MovementDynamicsQueryDto,
  MovementDynamicsReportDto,
  MovementDynamicsRowDto,
  ProductPeriodDto,
  ReportPeriodDto,
  ReportProductDto,
} from './reports.dto'
import type { ReportPeriod } from './reports.types'

/** Quantities moved in one period, by kind. */
interface MovedQuantities {
  /** Received quantity. */
  receipts: Prisma.Decimal
  /** Shipped quantity. */
  shipments: Prisma.Decimal
  /** Written-off quantity. */
  writeOffs: Prisma.Decimal
}

/** Which total a movement type adds to; outgoing kinds count their deltas with the opposite sign. */
const MOVED_TOTAL: Record<MovementType, keyof MovedQuantities> = {
  [MovementType.RECEIPT]: 'receipts',
  [MovementType.SHIPMENT]: 'shipments',
  [MovementType.WRITE_OFF]: 'writeOffs',
}

/**
 * Creates empty totals.
 *
 * @returns Zero for every kind.
 */
function emptyTotals(): MovedQuantities {
  const zero = new Prisma.Decimal(0)
  return { receipts: zero, shipments: zero, writeOffs: zero }
}

/**
 * Report of the movement dynamics: per product the opening quantity, receipts, shipments and
 * write-offs of a range of days (also per day, week or month) and the closing quantity.
 */
@Injectable()
export class MovementDynamicsReportService {
  /**
   * Creates the service.
   *
   * @param ledger - The stock ledger.
   */
  constructor(private readonly ledger: StockLedgerService) {}

  /**
   * Builds one page of the movement dynamics: one products query, one aggregate for the opening
   * quantities and one ordered read of the entries of the range.
   *
   * @param query - Range, granularity, filters and page.
   * @returns The rows of the page.
   * @throws BadRequestException if the range is reversed, ends in the future or has too many
   * periods.
   */
  async generate(query: MovementDynamicsQueryDto): Promise<MovementDynamicsReportDto> {
    assertDateRange(query.from, query.to)
    assertNotFuture(query.to, 'to')
    const periods = splitReportPeriods(query.from, query.to, query.granularity)
    const rangeStart = startOfLocalDay(query.from)
    const rangeEnd = startOfNextDay(query.to)
    const [products, total] = await this.ledger.listLedgerProducts(
      query.toLedgerFilter(rangeEnd),
      query,
    )
    const productIds = products.map((product) => product.id)
    const [openings, entriesByProduct] =
      productIds.length > 0
        ? await Promise.all([
            this.ledger.quantitiesAsOf(rangeStart, { productIds }),
            this.ledger.getEntriesByProduct({
              productIds,
              occurredFrom: rangeStart,
              occurredBefore: rangeEnd,
            }),
          ])
        : [new Map<string, Prisma.Decimal>(), new Map<string, LedgerEntry[]>()]
    return Object.assign(new MovementDynamicsReportDto(), {
      from: query.from,
      to: query.to,
      granularity: query.granularity,
      periods: periods.map(({ start, end }) =>
        Object.assign(new ReportPeriodDto(), { start, end }),
      ),
      items: products.map((product) =>
        this.buildRow(
          product,
          openings.get(product.id) ?? new Prisma.Decimal(0),
          entriesByProduct.get(product.id) ?? [],
          periods,
        ),
      ),
      total,
      page: query.page,
      pageSize: query.pageSize,
    })
  }

  /**
   * Adds up the entries of one product per period and carries the quantity through the periods.
   *
   * @param product - The product.
   * @param openingQuantity - Its quantity at the start of the range.
   * @param entries - Its entries of the range, in ledger order.
   * @param periods - The report periods.
   * @returns The row of the product.
   */
  private buildRow(
    product: LevelWithRelations,
    openingQuantity: Prisma.Decimal,
    entries: LedgerEntry[],
    periods: ReportPeriod[],
  ): MovementDynamicsRowDto {
    const periodTotals = periods.map(() => emptyTotals())
    let periodIndex = 0
    for (const entry of entries) {
      while (entry.occurredAt >= periods[periodIndex].endsBefore) {
        periodIndex++
      }
      const totals = periodTotals[periodIndex]
      const kind = MOVED_TOTAL[entry.type]
      // Receipts count their deltas as they are, outgoing kinds with the opposite sign
      totals[kind] =
        kind === 'receipts'
          ? totals[kind].plus(entry.quantityDelta)
          : totals[kind].minus(entry.quantityDelta)
    }
    const rangeTotals = emptyTotals()
    let closingQuantity = openingQuantity
    const periodRows: ProductPeriodDto[] = periodTotals.map((totals, index) => {
      rangeTotals.receipts = rangeTotals.receipts.plus(totals.receipts)
      rangeTotals.shipments = rangeTotals.shipments.plus(totals.shipments)
      rangeTotals.writeOffs = rangeTotals.writeOffs.plus(totals.writeOffs)
      closingQuantity = closingQuantity
        .plus(totals.receipts)
        .minus(totals.shipments)
        .minus(totals.writeOffs)
      return Object.assign(new ProductPeriodDto(), {
        start: periods[index].start,
        receipts: toQuantity(totals.receipts),
        shipments: toQuantity(totals.shipments),
        writeOffs: toQuantity(totals.writeOffs),
        closingQuantity: toQuantity(closingQuantity),
      })
    })
    return Object.assign(new MovementDynamicsRowDto(), {
      product: ReportProductDto.fromRecord(product),
      openingQuantity: toQuantity(openingQuantity),
      receipts: toQuantity(rangeTotals.receipts),
      shipments: toQuantity(rangeTotals.shipments),
      writeOffs: toQuantity(rangeTotals.writeOffs),
      closingQuantity: toQuantity(closingQuantity),
      periods: periodRows,
    })
  }
}
