import { DocumentStatus } from '../../../generated/prisma/enums'
import type { StockChangedEvent } from '../../stock/events/stock-observer'
import { CancelledState } from './cancelled-state'
import { type DocumentActionContext, DocumentState } from './document-state'
import type { StockDocumentModel } from './stock-document.model'

/**
 * Concrete state POSTED: the document is part of the stock; it can be printed and cancelled.
 */
export class PostedState extends DocumentState {
  /** Status this state stands for. */
  readonly status: DocumentStatus = DocumentStatus.POSTED

  /**
   * Allows printing: a posted document is a valid waybill or act.
   *
   * @param document - The document.
   */
  override print(document: StockDocumentModel): void {
    // Allowed: nothing to check
  }

  /**
   * Cancels the document: the handler of its type writes reversing movements, then the
   * document becomes CANCELLED.
   *
   * @param document - The document.
   * @param context - Handler, transaction, user and time of the cancellation.
   * @returns The stock changes, to be published after the commit.
   */
  override async cancel(
    document: StockDocumentModel,
    context: DocumentActionContext,
  ): Promise<StockChangedEvent[]> {
    const events = await context.handler.cancel(document, context.transaction, context.occurredAt)
    document.markCancelled(context.userId, context.occurredAt)
    document.transitionTo(new CancelledState())
    return events
  }
}
