import type { Prisma } from '../../generated/prisma/client'
import type { MovementType } from '../../generated/prisma/enums'

/**
 * Stock data of a product, read while its row is locked.
 */
export interface ProductStock {
  /** Identifier of the product. */
  productId: string
  /** Article number. */
  sku: string
  /** Name. */
  name: string
  /** Quantity on hand at the moment of the lock. */
  quantity: Prisma.Decimal
  /** Low-stock threshold; 0 means none. */
  minStockLevel: Prisma.Decimal
}

/**
 * A ledger entry that is about to be written.
 */
export interface NewStockMovement {
  /** Product that moves. */
  productId: string
  /** Document that causes the movement. */
  documentId: string
  /** Line of that document. */
  documentLineId: string
  /** Kind of movement; a reversal keeps the kind of the movement it reverses. */
  type: MovementType
  /** Signed change of the quantity. */
  quantityDelta: Prisma.Decimal
  /** Purchase cost per unit; required for receipts, empty for outgoing movements. */
  unitCost: Prisma.Decimal | null
  /** Time of posting or cancellation. */
  occurredAt: Date
  /** Movement this entry reverses, or `null` for an original movement. */
  reversalOfId: string | null
}

/**
 * Optional conditions of the movement list.
 */
export interface MovementFilter {
  /** Movements of this product. */
  productId?: string
  /** Movements of this kind. */
  type?: MovementType
  /** Movements of this document. */
  documentId?: string
  /** Movements at or after this moment. */
  occurredFrom?: Date
  /** Movements before this moment. */
  occurredBefore?: Date
}

/**
 * Optional conditions of the stock level list; only active products are listed.
 */
export interface LevelFilter {
  /** Part of the name or of the article number, case-insensitive. */
  search?: string
  /** Category of the products. */
  categoryId?: string
  /** Whether the stock of the products is low. */
  lowStock?: boolean
}

/**
 * A ledger entry as the valuation strategies read it.
 */
export interface LedgerEntry {
  /** Identifier of the movement. */
  movementId: string
  /** Product that moved. */
  productId: string
  /** Kind of movement; a reversal keeps the kind of the movement it reverses. */
  type: MovementType
  /** Signed change of the quantity. */
  quantityDelta: Prisma.Decimal
  /** Purchase cost per unit of a receipt and of its reversal; empty for outgoing movements. */
  unitCost: Prisma.Decimal | null
  /** Time of posting or cancellation. */
  occurredAt: Date
  /** Movement this entry reverses, or `null` for an original movement. */
  reversalOfId: string | null
}

/**
 * Optional conditions of the ledger reads of the reports.
 */
export interface LedgerFilter {
  /** Only these products. */
  productIds?: string[]
  /** Only products of this category. */
  categoryId?: string
  /** Part of the product name or article number, case-insensitive. */
  search?: string
  /** Entries at or after this moment. */
  occurredFrom?: Date
  /** Entries before this moment. */
  occurredBefore?: Date
}
