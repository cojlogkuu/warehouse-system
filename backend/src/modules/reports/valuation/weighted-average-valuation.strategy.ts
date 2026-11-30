import { Injectable } from '@nestjs/common'
import { Prisma } from '../../../generated/prisma/client'
import { ValuationMethod } from '../../../generated/prisma/enums'
import type { LedgerEntry } from '../../stock/stock.types'
import {
  averageValuation,
  classifyEntry,
  type ProductValuation,
  type ValuationStrategy,
} from './valuation-strategy'

/** Running state of the moving average: quantity on hand and its value. */
interface AverageState {
  /** Quantity on hand; below zero only while a deficit is open. */
  quantity: Prisma.Decimal
  /** Value of the quantity on hand; zero when the quantity is not positive. */
  stockValue: Prisma.Decimal
  /** Last average cost per unit, used while the quantity is not positive. */
  lastAverage: Prisma.Decimal
}

/**
 * Adds incoming units at a cost per unit. When the stock is not positive (an open deficit), the
 * incoming units first cover the deficit and what is left is valued at their own cost.
 *
 * @param state - The running state; changed in place.
 * @param quantity - Incoming units.
 * @param unitCost - Cost per incoming unit.
 */
function addUnitsAtCost(
  state: AverageState,
  quantity: Prisma.Decimal,
  unitCost: Prisma.Decimal,
): void {
  const wasPositive = state.quantity.gt(0)
  state.quantity = state.quantity.plus(quantity)
  if (!wasPositive) {
    state.stockValue = state.quantity.gt(0) ? state.quantity.times(unitCost) : new Prisma.Decimal(0)
    state.lastAverage = unitCost
    return
  }
  state.stockValue = state.stockValue.plus(quantity.times(unitCost))
}

/**
 * Concrete strategy of the Strategy pattern: moving weighted average. The average cost per unit
 * is value / quantity, recomputed after every entry of the ledger:
 *
 * - a receipt adds its units at its purchase cost;
 * - a shipment or write-off leaves at the current average, which is remembered per movement;
 * - its reversal comes back at that remembered cost;
 * - a receipt reversal removes its units at the receipt's own cost (the exact undo of a mistaken
 *   receipt when nothing left the stock in between); if that would make the value negative, it
 *   removes them at the current average instead.
 */
@Injectable()
export class WeightedAverageValuationStrategy implements ValuationStrategy {
  /** The valuation method this strategy implements. */
  readonly method = ValuationMethod.WEIGHTED_AVERAGE

  /**
   * Values the stock of one product with the moving average cost.
   *
   * @param entries - The ledger entries of the product up to the report date, in ledger order.
   * @returns Quantity, average unit cost and value.
   */
  valuate(entries: LedgerEntry[]): ProductValuation {
    const zero = new Prisma.Decimal(0)
    const state: AverageState = { quantity: zero, stockValue: zero, lastAverage: zero }
    const outgoingCosts = new Map<string, Prisma.Decimal>()
    for (const entry of entries) {
      const quantity = entry.quantityDelta.abs()
      const unitCost = entry.unitCost ?? zero
      switch (classifyEntry(entry)) {
        case 'RECEIPT':
          addUnitsAtCost(state, quantity, unitCost)
          break
        case 'OUTGOING': {
          const average = state.quantity.gt(0)
            ? state.stockValue.div(state.quantity)
            : state.lastAverage
          outgoingCosts.set(entry.movementId, average)
          state.lastAverage = average
          state.quantity = state.quantity.minus(quantity)
          state.stockValue = state.quantity.gt(0)
            ? state.stockValue.minus(quantity.times(average))
            : zero
          break
        }
        case 'OUTGOING_REVERSAL':
          addUnitsAtCost(
            state,
            quantity,
            outgoingCosts.get(entry.reversalOfId ?? '') ?? state.lastAverage,
          )
          break
        case 'RECEIPT_REVERSAL': {
          const remaining = state.quantity.minus(quantity)
          if (remaining.lte(0)) {
            state.stockValue = zero
          } else {
            const atReceiptCost = state.stockValue.minus(quantity.times(unitCost))
            state.stockValue = atReceiptCost.gte(0)
              ? atReceiptCost
              : state.stockValue.minus(quantity.times(state.stockValue.div(state.quantity)))
          }
          state.quantity = remaining
          break
        }
      }
      if (state.quantity.gt(0)) {
        state.lastAverage = state.stockValue.div(state.quantity)
      }
    }
    return averageValuation(state.quantity, state.stockValue)
  }
}
