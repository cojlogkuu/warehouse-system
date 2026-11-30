import type { Prisma } from '../../../generated/prisma/client'

/**
 * Change of the stock of one product, published after the change has been committed.
 */
export interface StockChangedEvent {
  /** Identifier of the product. */
  productId: string
  /** Article number. */
  sku: string
  /** Name of the product. */
  productName: string
  /** Quantity before the change. */
  previousQuantity: Prisma.Decimal
  /** Quantity after the change. */
  newQuantity: Prisma.Decimal
  /** Low-stock threshold after the change; 0 means none. */
  minStockLevel: Prisma.Decimal
  /** Document that changed the stock, or `null` if the threshold of the product changed. */
  documentId: string | null
  /** Time of the change. */
  occurredAt: Date
}

/**
 * Observer of the Observer pattern: reacts to committed stock changes.
 */
export interface StockObserver {
  /**
   * Reacts to the change of the stock of one product.
   *
   * @param event - The change.
   * @returns A promise that resolves once the reaction is complete.
   */
  onStockChanged(event: StockChangedEvent): Promise<void>
}
