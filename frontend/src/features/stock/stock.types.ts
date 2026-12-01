import type { SortOrder } from '@/common/types'
import type { Category } from '@/features/categories/categories.types'
import type { DocumentType } from '@/features/documents/documents.types'
import type { ProductSummary } from '@/features/products/products.types'
import type { Unit } from '@/features/units/units.types'

/** Kind of a ledger movement; a reversal keeps the kind of its original. */
export type MovementType = DocumentType

/** Current stock of one active product. Decimals are strings. */
export interface StockLevel {
  productId: string
  sku: string
  name: string
  category: Category
  unit: Unit
  quantity: string
  minStockLevel: string
  lowStock: boolean
}

/** Query parameters of the stock list. */
export interface StockFilter {
  search?: string | undefined
  categoryId?: string | undefined
  lowStock?: boolean | undefined
}

/** The document a movement belongs to. */
export interface MovementDocument {
  id: string
  number: string
  type: DocumentType
}

/** One entry of the ledger. `quantityDelta` is signed. */
export interface StockMovement {
  id: string
  type: MovementType
  quantityDelta: string
  unitCost: string | null
  occurredAt: string
  reversalOfId: string | null
  product: ProductSummary
  document: MovementDocument
  documentLineId: string
}

/** Query parameters of the movement history. */
export interface MovementFilter {
  productId?: string | undefined
  type?: MovementType | undefined
  documentId?: string | undefined
  from?: string | undefined
  to?: string | undefined
  page: number
  pageSize: number
  sortOrder: SortOrder
}
