import { Injectable } from '@nestjs/common'
import { Prisma, type StockMovement } from '../../generated/prisma/client'
import type { StockChangedEvent } from './events/stock-observer'
import type { LevelWithRelations } from './stock.dto'
import type { LevelFilter, ProductStock } from './stock.types'
import { StockLevelsRepository } from './stock-levels.repository'

/**
 * Tells whether the stock of a product is low: there is a threshold and the quantity is at or
 * below it. The same rule as the `lowStock` filter of the product and stock lists.
 *
 * @param quantity - Quantity on hand.
 * @param minStockLevel - Low-stock threshold; 0 means none.
 * @returns `true` if the stock is low.
 */
export function isLowStock(quantity: Prisma.Decimal, minStockLevel: Prisma.Decimal): boolean {
  return minStockLevel.greaterThan(0) && quantity.lessThanOrEqualTo(minStockLevel)
}

/**
 * Adds up the quantity changes of movements per product. A document may list a product on
 * more than one line.
 *
 * @param movements - Movements, written or about to be written.
 * @returns The total change per product identifier.
 */
export function sumDeltasByProduct(
  movements: Pick<StockMovement, 'productId' | 'quantityDelta'>[],
): Map<string, Prisma.Decimal> {
  const deltas = new Map<string, Prisma.Decimal>()
  for (const { productId, quantityDelta } of movements) {
    deltas.set(productId, (deltas.get(productId) ?? new Prisma.Decimal(0)).plus(quantityDelta))
  }
  return deltas
}

/**
 * Keeps the cached quantity of every product equal to the sum of its ledger entries. Changes
 * happen only under the row locks of the products, in the transaction that writes the ledger.
 */
@Injectable()
export class StockLevelService {
  /**
   * Creates the service.
   *
   * @param levels - Data access for the cached quantities.
   */
  constructor(private readonly levels: StockLevelsRepository) {}

  /**
   * Locks the rows of the products, ordered by identifier, and reads their stock.
   *
   * @param productIds - Identifiers of the products; duplicates are allowed.
   * @param transaction - Transaction of the posting or cancellation.
   * @returns The stock of every product by identifier.
   * @throws Error if a product does not exist, which the foreign keys of the lines rule out.
   */
  async lockProducts(
    productIds: string[],
    transaction: Prisma.TransactionClient,
  ): Promise<Map<string, ProductStock>> {
    const distinctIds = [...new Set(productIds)].sort()
    if (distinctIds.length === 0) {
      return new Map()
    }
    const rows = await this.levels.lockForUpdate(distinctIds, transaction)
    if (rows.length !== distinctIds.length) {
      throw new Error('A product of the document does not exist')
    }
    return new Map(
      rows.map((row) => [
        row.id,
        {
          productId: row.id,
          sku: row.sku,
          name: row.name,
          quantity: row.quantity,
          minStockLevel: row.minStockLevel,
        },
      ]),
    )
  }

  /**
   * Applies written movements to the cached quantities of their locked products.
   *
   * @param movements - Movements just written to the ledger.
   * @param locked - Stock of the products as read under their locks.
   * @param documentId - Document that caused the movements.
   * @param transaction - Transaction that holds the locks.
   * @returns One event per product, to be published after the commit.
   * @throws Error if a product was not locked.
   */
  async applyMovements(
    movements: StockMovement[],
    locked: Map<string, ProductStock>,
    documentId: string,
    transaction: Prisma.TransactionClient,
  ): Promise<StockChangedEvent[]> {
    const deltas = [...sumDeltasByProduct(movements)].sort(([firstId], [secondId]) =>
      firstId.localeCompare(secondId),
    )
    // All movements of one posting or cancellation share the same time
    const occurredAt = movements.at(0)?.occurredAt ?? new Date()
    const events: StockChangedEvent[] = []
    for (const [productId, quantityDelta] of deltas) {
      const stock = locked.get(productId)
      if (!stock) {
        throw new Error(`Product ${productId} was changed without its lock`)
      }
      await this.levels.update(productId, quantityDelta, transaction)
      events.push({
        productId,
        sku: stock.sku,
        productName: stock.name,
        previousQuantity: stock.quantity,
        newQuantity: stock.quantity.plus(quantityDelta),
        minStockLevel: stock.minStockLevel,
        documentId,
        occurredAt,
      })
    }
    return events
  }

  /**
   * Reads the stock levels of the active products.
   *
   * @param filter - Conditions the products must meet.
   * @returns The products, ordered by name.
   */
  listLevels(filter: LevelFilter): Promise<LevelWithRelations[]> {
    return this.levels.findAll(filter)
  }
}
