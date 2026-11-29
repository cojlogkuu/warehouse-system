import type { Prisma } from '../../../generated/prisma/client'
import { MovementType } from '../../../generated/prisma/enums'
import { CUSTOMER_TYPES } from '../documents.constants'
import type { DocumentLineData } from '../documents.types'
import type { StockDocumentModel } from '../state/stock-document.model'
import { assertCounterpartyAllowed, StockDocumentPoster } from './stock-document-poster'

/**
 * Concrete class of the Template Method pattern for shipments: stock goes out to a customer
 * and must be available.
 */
export class ShipmentPoster extends StockDocumentPoster {
  /**
   * Requires an active customer.
   *
   * @param document - The shipment to post.
   * @throws DocumentValidationException if the customer is missing or unusable.
   */
  protected validateHeader(document: StockDocumentModel): void {
    assertCounterpartyAllowed(document, CUSTOMER_TYPES)
  }

  /**
   * Returns the movement type of a shipment.
   *
   * @returns `SHIPMENT`.
   */
  protected movementType(): MovementType {
    return MovementType.SHIPMENT
  }

  /**
   * Removes the quantity of the line.
   *
   * @param line - A line of the shipment.
   * @returns The negative quantity.
   */
  protected signedQuantity(line: DocumentLineData): Prisma.Decimal {
    return line.quantity.negated()
  }

  /**
   * Outgoing stock has no cost of its own; the valuation derives it from the ledger.
   *
   * @param line - A line of the shipment.
   * @returns `null`.
   */
  protected unitCost(line: DocumentLineData): Prisma.Decimal | null {
    return null
  }

  /**
   * A shipment cannot take more than the stock on hand.
   *
   * @returns `true`.
   */
  protected override requiresAvailableStock(): boolean {
    return true
  }
}
