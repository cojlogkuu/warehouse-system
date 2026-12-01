import type { ProductSummary } from '@/features/products/products.types'
import type { UserSummary } from '@/features/users/users.types'

/** Where a low-stock alert is in its lifecycle. */
export type NotificationStatus = 'ACTIVE' | 'ACKNOWLEDGED' | 'RESOLVED'

/** A low-stock alert. Decimals are strings. */
export interface StockNotification {
  id: string
  type: 'LOW_STOCK'
  status: NotificationStatus
  product: ProductSummary
  message: string
  quantityAtAlert: string
  minStockLevel: string
  acknowledgedBy: UserSummary | null
  acknowledgedAt: string | null
  resolvedAt: string | null
  createdAt: string
}

/** Answer of the counting route. */
export interface NotificationCount {
  count: number
}
