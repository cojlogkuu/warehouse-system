import { Prisma } from '../../../generated/prisma/client'
import { MovementType, type ValuationMethod } from '../../../generated/prisma/enums'
import type { LedgerEntry } from '../../stock/stock.types'

/**
 * Value of the stock of one product as of a date.
 */
export interface ProductValuation {
  /** Quantity on hand (sum of the ledger deltas). */
  quantity: Prisma.Decimal
  /** Cost per unit: value divided by quantity, or the purchase price for the last purchase price method. */
  unitCost: Prisma.Decimal
  /** Value of the quantity on hand, not yet rounded. */
  totalValue: Prisma.Decimal
}

/**
 * Strategy of the Strategy pattern: one way to value the stock of a product from its ledger.
 */
export interface ValuationStrategy {
  /** The valuation method this strategy implements. */
  readonly method: ValuationMethod

  /**
   * Values the stock of one product.
   *
   * @param entries - The ledger entries of the product up to the report date, in ledger order.
   * @returns Quantity, unit cost and value.
   */
  valuate(entries: LedgerEntry[]): ProductValuation
}

/** The four kinds of ledger entries the strategies tell apart. */
export type EntryKind = 'RECEIPT' | 'OUTGOING' | 'OUTGOING_REVERSAL' | 'RECEIPT_REVERSAL'

/**
 * Tells what a ledger entry does: a receipt, a shipment or write-off (outgoing), or the
 * reversal of either.
 *
 * @param entry - The ledger entry.
 * @returns Its kind.
 */
export function classifyEntry(entry: LedgerEntry): EntryKind {
  const isReceipt = entry.type === MovementType.RECEIPT
  if (entry.reversalOfId === null) {
    return isReceipt ? 'RECEIPT' : 'OUTGOING'
  }
  return isReceipt ? 'RECEIPT_REVERSAL' : 'OUTGOING_REVERSAL'
}

/**
 * Adds up the quantity deltas of ledger entries.
 *
 * @param entries - The entries.
 * @returns The quantity on hand after them.
 */
export function sumDeltas(entries: LedgerEntry[]): Prisma.Decimal {
  return entries.reduce((total, entry) => total.plus(entry.quantityDelta), new Prisma.Decimal(0))
}

/**
 * Builds a valuation whose unit cost is the average cost of the units on hand. A quantity of
 * zero or below (possible only for a moment, see the FIFO deficits) has value and unit cost 0.
 *
 * @param quantity - Quantity on hand.
 * @param totalValue - Value of that quantity.
 * @returns The valuation.
 */
export function averageValuation(
  quantity: Prisma.Decimal,
  totalValue: Prisma.Decimal,
): ProductValuation {
  if (quantity.lte(0)) {
    return { quantity, unitCost: new Prisma.Decimal(0), totalValue: new Prisma.Decimal(0) }
  }
  return { quantity, unitCost: totalValue.div(quantity), totalValue }
}
