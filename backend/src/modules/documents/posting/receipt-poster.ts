import type { Prisma } from '../../../generated/prisma/client'
import { MovementType } from '../../../generated/prisma/enums'
import { SUPPLIER_TYPES } from '../documents.constants'
import { DocumentValidationException } from '../documents.exceptions'
import type { DocumentLineData } from '../documents.types'
import type { StockDocumentModel } from '../state/stock-document.model'
import { assertCounterpartyAllowed, StockDocumentPoster } from './stock-document-poster'

/**
 * Concrete class of the Template Method pattern for receipts: stock comes in from a supplier
 * at the purchase price of each line.
 */
export class ReceiptPoster extends StockDocumentPoster {
  /**
   * Requires an active supplier and a purchase price on every line.
   *
   * @param document - The receipt to post.
   * @throws DocumentValidationException if one of them is missing or unusable.
   */
  protected validateHeader(document: StockDocumentModel): void {
    assertCounterpartyAllowed(document, SUPPLIER_TYPES)
    const unpricedLine = document.lines.find((line) => line.unitPrice === null)
    if (unpricedLine) {
      throw new DocumentValidationException(
        `Line ${unpricedLine.lineNo.toString()} of a receipt needs a unit price`,
      )
    }
  }

  /**
   * Returns the movement type of a receipt.
   *
   * @returns `RECEIPT`.
   */
  protected movementType(): MovementType {
    return MovementType.RECEIPT
  }

  /**
   * Adds the quantity of the line.
   *
   * @param line - A line of the receipt.
   * @returns The positive quantity.
   */
  protected signedQuantity(line: DocumentLineData): Prisma.Decimal {
    return line.quantity
  }

  /**
   * Uses the purchase price of the line as the cost of the new stock.
   *
   * @param line - A line of the receipt.
   * @returns The purchase price.
   */
  protected unitCost(line: DocumentLineData): Prisma.Decimal | null {
    return line.unitPrice
  }
}
