import type { Prisma } from '../../generated/prisma/client'

/** A stored document together with its counterparty, authors and lines. */
export type DocumentWithLines = Prisma.StockDocumentGetPayload<{
  include: {
    counterparty: true
    createdBy: { select: { id: true; fullName: true } }
    postedBy: { select: { id: true; fullName: true } }
    cancelledBy: { select: { id: true; fullName: true } }
    lines: {
      include: {
        product: { select: { id: true; sku: true; name: true; unit: { select: { code: true } } } }
      }
    }
  }
}>

/**
 * A line of a document as the posting and printing classes see it.
 */
export interface DocumentLineData {
  /** Identifier of the line. */
  lineId: string
  /** Position of the line, starting with 1. */
  lineNo: number
  /** Identifier of the product. */
  productId: string
  /** Article number of the product. */
  sku: string
  /** Name of the product. */
  productName: string
  /** Code of the unit of measure. */
  unitCode: string
  /** Quantity, always positive. */
  quantity: Prisma.Decimal
  /** Purchase price (receipt) or selling price (shipment); none for a write-off. */
  unitPrice: Prisma.Decimal | null
}
