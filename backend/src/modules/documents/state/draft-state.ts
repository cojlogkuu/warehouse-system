import { DocumentStatus } from '../../../generated/prisma/enums'
import type { StockChangedEvent } from '../../stock/events/stock-observer'
import { type DocumentActionContext, DocumentState } from './document-state'
import { PostedState } from './posted-state'
import type { StockDocumentModel } from './stock-document.model'

/**
 * Concrete state DRAFT: the document can be edited, deleted and posted; it does not affect the
 * stock yet.
 */
export class DraftState extends DocumentState {
  /** Status this state stands for. */
  readonly status: DocumentStatus = DocumentStatus.DRAFT

  /**
   * Allows editing: a draft can be changed freely.
   *
   * @param document - The document.
   */
  override edit(document: StockDocumentModel): void {
    // A draft may be edited
  }

  /**
   * Allows deleting: a draft has not touched the stock.
   *
   * @param document - The document.
   */
  override discard(document: StockDocumentModel): void {
    // A draft may be deleted
  }

  /**
   * Posts the draft: the handler of its type writes the ledger and the stock levels, then the
   * document becomes POSTED.
   *
   * @param document - The document.
   * @param context - Handler, transaction, user and time of the posting.
   * @returns The stock changes, to be published after the commit.
   */
  override async post(
    document: StockDocumentModel,
    context: DocumentActionContext,
  ): Promise<StockChangedEvent[]> {
    const events = await context.handler.post(document, context.transaction, context.occurredAt)
    document.markPosted(context.userId, context.occurredAt)
    document.transitionTo(new PostedState())
    return events
  }
}
