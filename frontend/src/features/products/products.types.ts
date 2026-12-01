import type { SortOrder } from '@/common/types'
import type { Category } from '@/features/categories/categories.types'
import type { CounterpartySummary } from '@/features/counterparties/counterparties.types'
import type { Unit } from '@/features/units/units.types'

/** Field the product list can be sorted by. */
export type ProductSortField = 'name' | 'sku' | 'price' | 'quantity' | 'createdAt'

/** A product of the catalog. Decimals are strings. */
export interface Product {
  id: string
  sku: string
  name: string
  description: string | null
  category: Category
  unit: Unit
  supplier: CounterpartySummary | null
  price: string
  quantity: string
  minStockLevel: string
  lowStock: boolean
  isActive: boolean
  createdAt: string
  updatedAt: string
}

/** Body of the requests that create or change a product. The quantity cannot be written. */
export interface ProductPayload {
  sku: string
  name: string
  description: string | null
  categoryId: string
  unitId: string
  supplierId: string | null
  price: string
  minStockLevel: string
}

/** Query parameters of the product list. */
export interface ProductFilter {
  search?: string | undefined
  categoryId?: string | undefined
  lowStock?: boolean | undefined
  isActive?: boolean | undefined
  page: number
  pageSize: number
  sortBy: ProductSortField
  sortOrder: SortOrder
}

/** The part of a product that a document line, a movement or an alert carries with it. */
export interface ProductSummary {
  id: string
  sku: string
  name: string
}
