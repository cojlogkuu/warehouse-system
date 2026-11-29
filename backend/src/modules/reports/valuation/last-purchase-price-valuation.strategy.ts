import { Injectable } from '@nestjs/common'
import { Prisma } from '../../../generated/prisma/client'
import { ValuationMethod } from '../../../generated/prisma/enums'
import type { LedgerEntry } from '../../stock/stock.types'
import {
  classifyEntry,
  type ProductValuation,
  sumDeltas,
  type ValuationStrategy,
} from './valuation-strategy'

/**
 * Concrete strategy of the Strategy pattern: last purchase price. The whole quantity on hand is
 * valued at the cost of the latest receipt (ledger order) that is not reversed up to the report
 * date; 0 if there is none. A receipt cancelled after the report date still counts.
 */
@Injectable()
export class LastPurchasePriceValuationStrategy implements ValuationStrategy {
  /** The valuation method this strategy implements. */
  readonly method = ValuationMethod.LAST_PURCHASE_PRICE

  /**
   * Values the stock of one product at its last purchase price.
   *
   * @param entries - The ledger entries of the product up to the report date, in ledger order.
   * @returns Quantity, the purchase price (also for a quantity of 0) and value.
   */
  valuate(entries: LedgerEntry[]): ProductValuation {
    const reversedIds = new Set(entries.map((entry) => entry.reversalOfId))
    let lastPrice = new Prisma.Decimal(0)
    for (const entry of entries) {
      if (classifyEntry(entry) === 'RECEIPT' && !reversedIds.has(entry.movementId)) {
        lastPrice = entry.unitCost ?? lastPrice
      }
    }
    const quantity = sumDeltas(entries)
    const totalValue = quantity.gt(0) ? quantity.times(lastPrice) : new Prisma.Decimal(0)
    return { quantity, unitCost: lastPrice, totalValue }
  }
}
