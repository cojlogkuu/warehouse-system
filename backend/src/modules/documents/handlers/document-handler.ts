import type { Prisma } from '../../../generated/prisma/client'
import type { CounterpartyType, DocumentType } from '../../../generated/prisma/enums'
import type { StockChangedEvent } from '../../stock/events/stock-observer'
import type { StockDocumentPoster } from '../posting/stock-document-poster'
import type { StockDocumentModel } from '../state/stock-document.model'

/**
 * Creator of the Factory Method pattern: everything that differs between document types. Its
 * own `post` and `cancel` call the factory method `createPoster`, which each concrete handler
 * implements with the poster of its type.
 */
export abstract class DocumentHandler {
  /** Document type the handler serves. */
  abstract readonly type: DocumentType
  /** Prefix of the document numbers, such as `RCP`. */
  abstract readonly numberPrefix: string
  /** Counterparty types the document type accepts; empty if it has no counterparty. */
  abstract readonly allowedCounterpartyTypes: CounterpartyType[]

  /**
   * Posts a document with the poster of its type.
   *
   * @param document - The draft to post.
   * @param transaction - Transaction that holds the lock of the document row.
   * @param occurredAt - Time of the posting.
   * @returns One stock change per product.
   */
  post(
    document: StockDocumentModel,
    transaction: Prisma.TransactionClient,
    occurredAt: Date,
  ): Promise<StockChangedEvent[]> {
    return this.createPoster().post(document, transaction, occurredAt)
  }

  /**
   * Cancels a posted document with the poster of its type.
   *
   * @param document - The posted document.
   * @param transaction - Transaction that holds the lock of the document row.
   * @param occurredAt - Time of the cancellation.
   * @returns One stock change per product.
   */
  cancel(
    document: StockDocumentModel,
    transaction: Prisma.TransactionClient,
    occurredAt: Date,
  ): Promise<StockChangedEvent[]> {
    return this.createPoster().reverse(document, transaction, occurredAt)
  }

  /**
   * Factory method: creates the poster of the document type.
   *
   * @returns A new poster.
   */
  protected abstract createPoster(): StockDocumentPoster
}
