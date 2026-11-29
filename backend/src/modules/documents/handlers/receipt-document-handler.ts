import { Injectable } from '@nestjs/common'
import { type CounterpartyType, DocumentType } from '../../../generated/prisma/enums'
import { StockLedgerService } from '../../stock/stock-ledger.service'
import { StockLevelService } from '../../stock/stock-level.service'
import { SUPPLIER_TYPES } from '../documents.constants'
import { ReceiptPoster } from '../posting/receipt-poster'
import type { StockDocumentPoster } from '../posting/stock-document-poster'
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
   */
  constructor(
    private readonly ledger: StockLedgerService,
    private readonly levels: StockLevelService,
  ) {
    super()
  }

  /**
   * Creates the poster of receipts.
   *
   * @returns A new `ReceiptPoster`.
   */
  protected createPoster(): StockDocumentPoster {
    return new ReceiptPoster(this.ledger, this.levels)
  }
}
