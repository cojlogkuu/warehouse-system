import type { CounterpartyType } from '@/features/counterparties/counterparties.types'
import type { DocumentType, LineFormValues } from '@/features/documents/documents.types'

/** Whether the lines of a document type carry a unit price. */
export type PriceRule = 'required' | 'optional' | 'none'

/** What the interface needs to know about one document type. */
export interface DocumentTypeRules {
  /** The type. */
  type: DocumentType
  /** Address of the list of this type. */
  listPath: string
  /** Title of the list. */
  listTitle: string
  /** Name of one document, in lower case, for texts such as "New receipt". */
  documentName: string
  /** One line below the list title. */
  listDescription: string
  /** Name of the counterparty field, or `null` if the type has none. */
  counterpartyLabel: string | null
  /** Counterparty types the server accepts. */
  counterpartyTypes: readonly CounterpartyType[]
  /** Unit price of the lines. */
  priceRule: PriceRule
  /** Name of the price column. */
  priceLabel: string
  /** Whether the type needs a write-off reason. */
  hasReason: boolean
  /** What posting does to stock. */
  postEffect: string
  /** What cancelling does to stock. */
  cancelEffect: string
}

/**
 * The rules of each document type, as the server applies them: which counterparty, which price,
 * which reason, and what posting and cancelling do to stock.
 */
export const DOCUMENT_TYPE_RULES: Record<DocumentType, DocumentTypeRules> = {
  RECEIPT: {
    type: 'RECEIPT',
    listPath: '/receipts',
    listTitle: 'Receipts',
    documentName: 'receipt',
    listDescription: 'Goods received from suppliers. Posting adds them to stock.',
    counterpartyLabel: 'Supplier',
    counterpartyTypes: ['SUPPLIER', 'BOTH'],
    priceRule: 'required',
    priceLabel: 'Purchase price',
    hasReason: false,
    postEffect:
      'The quantities of its lines are added to stock and recorded in the ledger at their purchase prices.',
    cancelEffect:
      'Reversing movements take the received quantities out of stock again. This is refused if part of them has already left the warehouse.',
  },
  SHIPMENT: {
    type: 'SHIPMENT',
    listPath: '/shipments',
    listTitle: 'Shipments',
    documentName: 'shipment',
    listDescription: 'Goods sent to customers. Posting takes them out of stock.',
    counterpartyLabel: 'Customer',
    counterpartyTypes: ['CUSTOMER', 'BOTH'],
    priceRule: 'optional',
    priceLabel: 'Selling price',
    hasReason: false,
    postEffect:
      'The quantities of its lines are taken out of stock. Posting is refused if a product has less stock than the document needs.',
    cancelEffect: 'Reversing movements return the shipped quantities to stock.',
  },
  WRITE_OFF: {
    type: 'WRITE_OFF',
    listPath: '/write-offs',
    listTitle: 'Write-offs',
    documentName: 'write-off',
    listDescription: 'Damaged, expired, lost or missing goods. Posting takes them out of stock.',
    counterpartyLabel: null,
    counterpartyTypes: [],
    priceRule: 'none',
    priceLabel: '',
    hasReason: true,
    postEffect:
      'The quantities of its lines are taken out of stock. Posting is refused if a product has less stock than the document needs.',
    cancelEffect: 'Reversing movements return the written-off quantities to stock.',
  },
}

/** Values of a line that has just been added to the editor. */
export const EMPTY_LINE: LineFormValues = {
  productId: '',
  productText: '',
  unitCode: '',
  sellingPrice: '',
  quantity: '',
  unitPrice: '',
}
