import type { DocumentType, WriteOffReason } from '../../../generated/prisma/enums'

/** Which side of a document a party block shows. */
export type PartySide = 'company' | 'counterparty'

/** A party block of a printed document: its caption and whose data it shows. */
export interface PartyCaption {
  /** Caption printed before the party. */
  caption: string
  /** Whether the block shows the own company or the counterparty of the document. */
  side: PartySide
}

/**
 * Every text printed on documents, in one place, so that the language of the printouts can be
 * changed here alone. Values from the database (names, numbers, amounts) are printed as stored.
 */
export const PRINT_CAPTIONS = {
  /** Title of each document type. */
  titles: {
    RECEIPT: 'GOODS RECEIPT NOTE',
    SHIPMENT: 'INVOICE (WAYBILL)',
    WRITE_OFF: 'WRITE-OFF ACT',
  } satisfies Record<DocumentType, string>,
  /** Party blocks of each document type, in print order. */
  parties: {
    RECEIPT: [
      { caption: 'Supplier', side: 'counterparty' },
      { caption: 'Recipient', side: 'company' },
    ],
    SHIPMENT: [
      { caption: 'Supplier', side: 'company' },
      { caption: 'Customer', side: 'counterparty' },
    ],
    WRITE_OFF: [{ caption: 'Warehouse', side: 'company' }],
  } satisfies Record<DocumentType, PartyCaption[]>,
  /** Printed names of the write-off reasons. */
  writeOffReasons: {
    DAMAGED: 'Damaged',
    EXPIRED: 'Expired',
    LOST: 'Lost',
    SHORTAGE: 'Shortage',
    OTHER: 'Other',
  } satisfies Record<WriteOffReason, string>,
  /** Header lines. */
  header: {
    number: 'No.',
    dated: 'dated',
    posted: 'Posted',
    cancelledBanner: 'CANCELLED',
    cancelledNote: 'this document has no effect on stock',
  },
  /** Labels of the party and detail lines. */
  details: {
    taxId: 'Tax ID',
    address: 'Address',
    phone: 'Phone',
    reason: 'Reason',
    comment: 'Comment',
    notSpecified: 'not specified',
  },
  /** Column headers of the line tables. */
  columns: {
    lineNo: 'No.',
    sku: 'SKU',
    product: 'Product',
    unit: 'Unit',
    quantity: 'Quantity',
    unitPrice: 'Unit price',
    amount: 'Amount',
  },
  /** Labels of the totals. */
  totals: {
    positions: 'Positions',
    totalAmount: 'Total amount',
  },
  /** Captions of the signature blocks. */
  signatures: {
    releasedBy: 'Released by',
    receivedBy: 'Received by',
    commission: 'Commission',
    chairperson: 'Chairperson',
    member: 'Member',
    responsiblePerson: 'Materially responsible person',
    signature: 'signature',
    fullName: 'full name',
  },
  /** Texts of the page footer. */
  footer: {
    printed: 'Printed',
    page: 'Page',
    of: 'of',
  },
} as const
