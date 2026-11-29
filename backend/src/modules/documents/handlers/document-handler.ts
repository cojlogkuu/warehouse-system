import type { CompanyDetails } from '../../../common/types'
import type { Prisma } from '../../../generated/prisma/client'
import type { CounterpartyType, DocumentType } from '../../../generated/prisma/enums'
import type { StockChangedEvent } from '../../stock/events/stock-observer'
import type { StockDocumentPoster } from '../posting/stock-document-poster'
import type { PdfFile } from '../printing/pdf-file'
import type { PrintableDocumentBuilder } from '../printing/printable-document-builder'
import type { PrintableDocumentDirector } from '../printing/printable-document-director'
import type { StockDocumentModel } from '../state/stock-document.model'

/**
 * Creator of the Factory Method pattern: everything that differs between document types. Its
 * own `post`, `cancel` and `print` call the factory methods `createPoster` and
 * `createPrintBuilder`, which each concrete handler implements with the poster and the print
 * builder of its type.
 */
export abstract class DocumentHandler {
  /** Document type the handler serves. */
  abstract readonly type: DocumentType
  /** Prefix of the document numbers, such as `RCP`. */
  abstract readonly numberPrefix: string
  /** Counterparty types the document type accepts; empty if it has no counterparty. */
  abstract readonly allowedCounterpartyTypes: CounterpartyType[]

  /**
   * Creates the handler.
   *
   * @param director - Runs the construction steps of a printed document.
   */
  constructor(private readonly director: PrintableDocumentDirector) {}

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
   * Prints a document with the print builder of its type.
   *
   * @param document - The document to print.
   * @param company - Data of the company that runs the warehouse.
   * @returns The printed file.
   */
  print(document: StockDocumentModel, company: CompanyDetails): Promise<PdfFile> {
    return this.director.construct(this.createPrintBuilder(), document, company)
  }

  /**
   * Factory method: creates the poster of the document type.
   *
   * @returns A new poster.
   */
  protected abstract createPoster(): StockDocumentPoster

  /**
   * Factory method: creates the print builder of the document type.
   *
   * @returns A new print builder.
   */
  protected abstract createPrintBuilder(): PrintableDocumentBuilder
}
