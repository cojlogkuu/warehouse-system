import type { Prisma } from '../../../generated/prisma/client'
import type { DocumentStatus } from '../../../generated/prisma/enums'
import type { StockChangedEvent } from '../../stock/events/stock-observer'
import { InvalidDocumentTransitionException } from '../documents.exceptions'
import type { DocumentHandler } from '../handlers/document-handler'
import type { StockDocumentModel } from './stock-document.model'

/**
 * Everything a state needs to post or cancel a document.
 */
export interface DocumentActionContext {
  /** Handler of the document type; creates the poster. */
  handler: DocumentHandler
  /** Transaction that holds the lock of the document row. */
  transaction: Prisma.TransactionClient
  /** User who posts or cancels. */
  userId: string
  /** Time of the posting or cancellation (server time). */
  occurredAt: Date
}

/**
 * State of the State pattern. By default every action is rejected; each concrete state
 * overrides only the actions its status allows.
 */
export abstract class DocumentState {
  /** Status this state stands for. */
  abstract readonly status: DocumentStatus

  /**
   * Checks that the document may be edited.
   *
   * @param document - The document.
   * @throws InvalidDocumentTransitionException unless the state allows it.
   */
  edit(document: StockDocumentModel): void {
    this.reject(`edit document ${document.number}`)
  }

  /**
   * Checks that the document may be deleted.
   *
   * @param document - The document.
   * @throws InvalidDocumentTransitionException unless the state allows it.
   */
  discard(document: StockDocumentModel): void {
    this.reject(`delete document ${document.number}`)
  }

  /**
   * Checks that the document may be printed.
   *
   * @param document - The document.
   * @throws InvalidDocumentTransitionException unless the state allows it.
   */
  print(document: StockDocumentModel): void {
    this.reject(`print document ${document.number}`)
  }

  /**
   * Posts the document.
   *
   * @param document - The document.
   * @param context - Handler, transaction, user and time of the posting.
   * @returns The stock changes, to be published after the commit.
   * @throws InvalidDocumentTransitionException unless the state allows it.
   */
  post(document: StockDocumentModel, context: DocumentActionContext): Promise<StockChangedEvent[]> {
    return this.reject(`post document ${document.number}`)
  }

  /**
   * Cancels the document.
   *
   * @param document - The document.
   * @param context - Handler, transaction, user and time of the cancellation.
   * @returns The stock changes, to be published after the commit.
   * @throws InvalidDocumentTransitionException unless the state allows it.
   */
  cancel(
    document: StockDocumentModel,
    context: DocumentActionContext,
  ): Promise<StockChangedEvent[]> {
    return this.reject(`cancel document ${document.number}`)
  }

  /**
   * Rejects an action the status does not allow.
   *
   * @param action - The rejected action.
   * @returns Never; it always throws.
   * @throws InvalidDocumentTransitionException always.
   */
  protected reject(action: string): never {
    throw new InvalidDocumentTransitionException(`Cannot ${action}: it is ${this.status}`)
  }
}
