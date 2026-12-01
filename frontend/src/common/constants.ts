import type { Role } from '@/common/types'
import type { CounterpartyType } from '@/features/counterparties/counterparties.types'
import type {
  DocumentStatus,
  DocumentType,
  WriteOffReason,
} from '@/features/documents/documents.types'
import type { NotificationStatus } from '@/features/notifications/notifications.types'
import type { ValuationMethod } from '@/features/settings/settings.types'

/** Prefix of every API route; the development server forwards it to the backend. */
export const API_BASE_URL = '/api'

/** Roles, in the order they are offered. */
export const ROLES = ['ADMIN', 'MANAGER', 'STOREKEEPER', 'ACCOUNTANT'] as const

/** Names of the roles shown to the user. */
export const ROLE_LABELS: Record<Role, string> = {
  ADMIN: 'Administrator',
  MANAGER: 'Manager',
  STOREKEEPER: 'Storekeeper',
  ACCOUNTANT: 'Accountant',
}

/** Counterparty types, in the order they are offered. */
export const COUNTERPARTY_TYPES = ['SUPPLIER', 'CUSTOMER', 'BOTH'] as const

/** Names of the counterparty types shown to the user. */
export const COUNTERPARTY_TYPE_LABELS: Record<CounterpartyType, string> = {
  SUPPLIER: 'Supplier',
  CUSTOMER: 'Customer',
  BOTH: 'Supplier and customer',
}

/** Roots of the query keys; a change of one kind of record invalidates every query under it. */
export const QUERY_KEYS = {
  session: ['session'],
  users: ['users'],
  categories: ['categories'],
  units: ['units'],
  counterparties: ['counterparties'],
  products: ['products'],
  settings: ['settings'],
  documents: ['documents'],
  stock: ['stock'],
  movements: ['movements'],
  notifications: ['notifications'],
  reports: ['reports'],
} as const

/** Page sizes offered by paginated lists. */
export const PAGE_SIZES = [10, 20, 50, 100] as const

/** Page size of a list that was not told otherwise. */
export const DEFAULT_PAGE_SIZE = 20

/** Delay before a typed search term is sent. */
export const SEARCH_DELAY_MS = 300

/** Minimum number of characters of a password. */
export const MIN_PASSWORD_LENGTH = 12

/** Names of the document types shown to the user. */
export const DOCUMENT_TYPE_LABELS: Record<DocumentType, string> = {
  RECEIPT: 'Receipt',
  SHIPMENT: 'Shipment',
  WRITE_OFF: 'Write-off',
}

/** Names of the document statuses shown to the user. */
export const DOCUMENT_STATUS_LABELS: Record<DocumentStatus, string> = {
  DRAFT: 'Draft',
  POSTED: 'Posted',
  CANCELLED: 'Cancelled',
}

/** Write-off reasons, in the order they are offered. */
export const WRITE_OFF_REASONS = ['DAMAGED', 'EXPIRED', 'LOST', 'SHORTAGE', 'OTHER'] as const

/** Names of the write-off reasons shown to the user. */
export const REASON_LABELS: Record<WriteOffReason, string> = {
  DAMAGED: 'Damaged',
  EXPIRED: 'Expired',
  LOST: 'Lost',
  SHORTAGE: 'Shortage',
  OTHER: 'Other',
}

/** Names of the valuation methods shown to the user. */
export const VALUATION_LABELS: Record<ValuationMethod, string> = {
  FIFO: 'FIFO (first in, first out)',
  WEIGHTED_AVERAGE: 'Weighted average',
  LAST_PURCHASE_PRICE: 'Last purchase price',
}

/** Names of the alert statuses shown to the user. */
export const NOTIFICATION_STATUS_LABELS: Record<NotificationStatus, string> = {
  ACTIVE: 'Active',
  ACKNOWLEDGED: 'Acknowledged',
  RESOLVED: 'Resolved',
}

/** How often the number of active alerts is asked for while the tab is visible. */
export const NOTIFICATION_POLL_MS = 30_000

/** Most lines a document may have. */
export const MAX_DOCUMENT_LINES = 200
