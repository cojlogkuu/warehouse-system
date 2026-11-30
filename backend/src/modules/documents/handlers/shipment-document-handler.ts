import { Injectable } from '@nestjs/common'
import { type CounterpartyType, DocumentType } from '../../../generated/prisma/enums'
import { StockLedgerService } from '../../stock/stock-ledger.service'
import { StockLevelService } from '../../stock/stock-level.service'
import { CUSTOMER_TYPES } from '../documents.constants'
import { ShipmentPoster } from '../posting/shipment-poster'
import type { StockDocumentPoster } from '../posting/stock-document-poster'
import { InvoicePdfBuilder } from '../printing/invoice-pdf-builder'
import type { PrintableDocumentBuilder } from '../printing/printable-document-builder'
import { PrintableDocumentDirector } from '../printing/printable-document-director'
import { DocumentHandler } from './document-handler'

/**
 * Concrete creator of the Factory Method pattern for shipments.
 */
@Injectable()
export class ShipmentDocumentHandler extends DocumentHandler {
  /** Document type the handler serves. */
  readonly type: DocumentType = DocumentType.SHIPMENT
  /** Prefix of the document numbers. */
  readonly numberPrefix = 'SHP'
  /** Counterparty types the document type accepts. */
  readonly allowedCounterpartyTypes: CounterpartyType[] = CUSTOMER_TYPES

  /**
   * Creates the handler.
   *
   * @param ledger - The stock ledger, handed to the posters it creates.
   * @param levels - The cached stock levels, handed to the posters it creates.
   * @param director - Runs the construction steps of a printed document.
   */
  constructor(
    private readonly ledger: StockLedgerService,
    private readonly levels: StockLevelService,
    director: PrintableDocumentDirector,
  ) {
    super(director)
  }

  /**
   * Creates the poster of shipments.
   *
   * @returns A new `ShipmentPoster`.
   */
  protected createPoster(): StockDocumentPoster {
    return new ShipmentPoster(this.ledger, this.levels)
  }

  /**
   * Creates the print builder of shipments (invoice, waybill).
   *
   * @returns A new `InvoicePdfBuilder`.
   */
  protected createPrintBuilder(): PrintableDocumentBuilder {
    return new InvoicePdfBuilder()
  }
}
