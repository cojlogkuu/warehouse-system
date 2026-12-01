import type { SortOrder } from '@/common/types'
import type { CounterpartySummary } from '@/features/counterparties/counterparties.types'
import type { ProductSummary } from '@/features/products/products.types'
import type { UserSummary } from '@/features/users/users.types'

/** Kind of a stock document. */
export type DocumentType = 'RECEIPT' | 'SHIPMENT' | 'WRITE_OFF'

/** Where a document is in its lifecycle. */
export type DocumentStatus = 'DRAFT' | 'POSTED' | 'CANCELLED'

/** Why goods are written off. */
export type WriteOffReason = 'DAMAGED' | 'EXPIRED' | 'LOST' | 'SHORTAGE' | 'OTHER'

/** Field the document list can be sorted by. */
export type DocumentSortField = 'documentDate' | 'number' | 'createdAt' | 'postedAt'

/** A document in a list: the header without the lines. Decimals are strings. */
export interface DocumentSummary {
  id: string
  number: string
  type: DocumentType
  status: DocumentStatus
  /** Calendar date `YYYY-MM-DD`, informational. */
  documentDate: string
  counterparty: CounterpartySummary | null
  writeOffReason: WriteOffReason | null
  lineCount: number
  totalAmount: string
  postedAt: string | null
  cancelledAt: string | null
  createdAt: string
}

/** A line of a document. */
export interface DocumentLine {
  id: string
  lineNo: number
  product: ProductSummary
  unitCode: string
  quantity: string
  unitPrice: string | null
  amount: string | null
}

/** A document with its lines and the users who changed its state. */
export interface StockDocument extends DocumentSummary {
  comment: string | null
  createdBy: UserSummary
  postedBy: UserSummary | null
  cancelledBy: UserSummary | null
  lines: DocumentLine[]
  updatedAt: string
}

/** A line as sent to the server. */
export interface DocumentLinePayload {
  productId: string
  quantity: string
  unitPrice?: string
}

/** Body of the request that changes a draft; `lines` replaces all lines. */
export interface DocumentChanges {
  documentDate?: string
  counterpartyId?: string | null
  writeOffReason?: WriteOffReason | null
  comment?: string | null
  lines?: DocumentLinePayload[]
}

/** Body of the request that creates a draft. */
export interface NewDocument extends DocumentChanges {
  type: DocumentType
}

/** Query parameters of the document list. */
export interface DocumentFilter {
  type?: DocumentType | undefined
  status?: DocumentStatus | undefined
  counterpartyId?: string | undefined
  from?: string | undefined
  to?: string | undefined
  page: number
  pageSize: number
  sortBy: DocumentSortField
  sortOrder: SortOrder
}

/** A line as the editor holds it; product details are kept for display only. */
export interface LineFormValues {
  productId: string
  /** `SKU · Name` of the chosen product. */
  productText: string
  unitCode: string
  /** Current selling price of the product, used by a shipment line without a price. */
  sellingPrice: string
  quantity: string
  unitPrice: string
}

/** Values of the document editor. Empty texts mean "nothing chosen". */
export interface DocumentFormValues {
  documentDate: string
  counterpartyId: string
  writeOffReason: string
  comment: string
  lines: LineFormValues[]
}
