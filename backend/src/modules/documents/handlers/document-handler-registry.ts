import { Injectable } from '@nestjs/common'
import type { DocumentType } from '../../../generated/prisma/enums'
import type { DocumentHandler } from './document-handler'
import { ReceiptDocumentHandler } from './receipt-document-handler'
import { ShipmentDocumentHandler } from './shipment-document-handler'
import { WriteOffDocumentHandler } from './write-off-document-handler'

/**
 * Finds the handler of a document type, so that the documents service never switches on the
 * type. A new document type is a new handler registered here.
 */
@Injectable()
export class DocumentHandlerRegistry {
  private readonly handlers: Map<DocumentType, DocumentHandler>

  /**
   * Creates the registry.
   *
   * @param receiptHandler - Handler of receipts.
   * @param shipmentHandler - Handler of shipments.
   * @param writeOffHandler - Handler of write-offs.
   */
  constructor(
    receiptHandler: ReceiptDocumentHandler,
    shipmentHandler: ShipmentDocumentHandler,
    writeOffHandler: WriteOffDocumentHandler,
  ) {
    this.handlers = new Map(
      [receiptHandler, shipmentHandler, writeOffHandler].map((handler) => [handler.type, handler]),
    )
  }

  /**
   * Returns the handler of a document type.
   *
   * @param type - The document type.
   * @returns Its handler.
   * @throws Error if no handler is registered for the type.
   */
  getHandler(type: DocumentType): DocumentHandler {
    const handler = this.handlers.get(type)
    if (!handler) {
      throw new Error(`No handler is registered for document type ${type}`)
    }
    return handler
  }
}
