import type { Prisma } from '../../../generated/prisma/client'
import { MovementType } from '../../../generated/prisma/enums'
import { DocumentValidationException } from '../documents.exceptions'
import type { DocumentLineData } from '../documents.types'
import type { StockDocumentModel } from '../state/stock-document.model'
import { StockDocumentPoster } from './stock-document-poster'

/**
 * Concrete class of the Template Method pattern for write-offs: stock leaves without a
 * counterparty, for a stated reason, and must be available.
 */
export class WriteOffPoster extends StockDocumentPoster {
  /**
   * Requires the reason of the write-off.
   *
   * @param document - The write-off to post.
   * @throws DocumentValidationException if the reason is missing.
   */
  protected validateHeader(document: StockDocumentModel): void {
    if (!document.writeOffReason) {
      throw new DocumentValidationException(
        `Write-off ${document.number} needs a reason before it can be posted`,
      )
    }
  }

  /**
   * Returns the movement type of a write-off.
   *
   * @returns `WRITE_OFF`.
   */
  protected movementType(): MovementType {
    return MovementType.WRITE_OFF
  }

  /**
   * Removes the quantity of the line.
   *
   * @param line - A line of the write-off.
   * @returns The negative quantity.
   */
  protected signedQuantity(line: DocumentLineData): Prisma.Decimal {
    return line.quantity.negated()
  }

  /**
   * Outgoing stock has no cost of its own; the valuation derives it from the ledger.
   *
   * @param line - A line of the write-off.
   * @returns `null`.
   */
  protected unitCost(line: DocumentLineData): Prisma.Decimal | null {
    return null
  }

  /**
   * A write-off cannot remove more than the stock on hand.
   *
   * @returns `true`.
   */
  protected override requiresAvailableStock(): boolean {
    return true
  }
}
