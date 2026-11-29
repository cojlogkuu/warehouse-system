import { Injectable } from '@nestjs/common'
import { type CounterpartyType, DocumentType } from '../../../generated/prisma/enums'
import { StockLedgerService } from '../../stock/stock-ledger.service'
import { StockLevelService } from '../../stock/stock-level.service'
import { WriteOffPoster } from '../posting/write-off-poster'
import type { StockDocumentPoster } from '../posting/stock-document-poster'
import { WriteOffActPdfBuilder } from '../printing/write-off-act-pdf-builder'
import type { PrintableDocumentBuilder } from '../printing/printable-document-builder'
import { PrintableDocumentDirector } from '../printing/printable-document-director'
import { DocumentHandler } from './document-handler'

/**
 * Concrete creator of the Factory Method pattern for write-offs.
 */
@Injectable()
export class WriteOffDocumentHandler extends DocumentHandler {
  /** Document type the handler serves. */
  readonly type: DocumentType = DocumentType.WRITE_OFF
  /** Prefix of the document numbers. */
  readonly numberPrefix = 'WOF'
  /** Counterparty types the document type accepts. */
  readonly allowedCounterpartyTypes: CounterpartyType[] = []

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
   * Creates the poster of write-offs.
   *
   * @returns A new `WriteOffPoster`.
   */
  protected createPoster(): StockDocumentPoster {
    return new WriteOffPoster(this.ledger, this.levels)
  }

  /**
   * Creates the print builder of write-offs (write-off act).
   *
   * @returns A new `WriteOffActPdfBuilder`.
   */
  protected createPrintBuilder(): PrintableDocumentBuilder {
    return new WriteOffActPdfBuilder()
  }
}
