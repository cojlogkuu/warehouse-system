import { Injectable } from '@nestjs/common'
import { type CounterpartyType, DocumentType } from '../../../generated/prisma/enums'
import { StockLedgerService } from '../../stock/stock-ledger.service'
import { StockLevelService } from '../../stock/stock-level.service'
import { SUPPLIER_TYPES } from '../documents.constants'
import { ReceiptPoster } from '../posting/receipt-poster'
import type { StockDocumentPoster } from '../posting/stock-document-poster'
import { InvoicePdfBuilder } from '../printing/invoice-pdf-builder'
import type { PrintableDocumentBuilder } from '../printing/printable-document-builder'
import { PrintableDocumentDirector } from '../printing/printable-document-director'
import { DocumentHandler } from './document-handler'

/**
 * Concrete creator of the Factory Method pattern for receipts.
 */
@Injectable()
export class ReceiptDocumentHandler extends DocumentHandler {
  /** Document type the handler serves. */
  readonly type: DocumentType = DocumentType.RECEIPT
  /** Prefix of the document numbers. */
  readonly numberPrefix = 'RCP'
  /** Counterparty types the document type accepts. */
  readonly allowedCounterpartyTypes: CounterpartyType[] = SUPPLIER_TYPES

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
   * Creates the poster of receipts.
   *
   * @returns A new `ReceiptPoster`.
   */
  protected createPoster(): StockDocumentPoster {
    return new ReceiptPoster(this.ledger, this.levels)
  }

  /**
   * Creates the print builder of receipts (goods receipt note).
   *
   * @returns A new `InvoicePdfBuilder`.
   */
  protected createPrintBuilder(): PrintableDocumentBuilder {
    return new InvoicePdfBuilder()
  }
}
