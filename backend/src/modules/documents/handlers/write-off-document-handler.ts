import { Injectable } from '@nestjs/common'
import { type CounterpartyType, DocumentType } from '../../../generated/prisma/enums'
import { StockLedgerService } from '../../stock/stock-ledger.service'
import { StockLevelService } from '../../stock/stock-level.service'
import { WriteOffPoster } from '../posting/write-off-poster'
import type { StockDocumentPoster } from '../posting/stock-document-poster'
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
   */
  constructor(
    private readonly ledger: StockLedgerService,
    private readonly levels: StockLevelService,
  ) {
    super()
  }

  /**
   * Creates the poster of write-offs.
   *
   * @returns A new `WriteOffPoster`.
   */
  protected createPoster(): StockDocumentPoster {
    return new WriteOffPoster(this.ledger, this.levels)
  }
}
